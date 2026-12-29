/**
 * Zero-gimbal-lock 360° Sky Camera Controller.
 *
 * Uses the W3C DeviceOrientation Z-X'-Y'' rotation matrix in ENU world space
 * (+X East, +Y North, +Z Up) to map device orientation to camera yaw/pitch
 * without Euler gimbal lock when tilting toward the zenith sky.
 *
 * Supports:
 * - Android Chrome `deviceorientationabsolute` (true North)
 * - iOS Safari 13+ synchronous gesture-safe `requestPermission()` + smooth
 *   `webkitCompassHeading` offset calibration below steep zenith angles
 * - Automatic 950ms fallback to smooth drag-to-look 360° sky panning
 * - SSR / headless Node safety (no top-level `window` access)
 */

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

const RAW_MIN_PITCH_DEG = -12;
const MIN_PITCH_FLOOR_DEG = 18;
const MIN_PITCH_CEIL_DEG = 36;
const MIN_PITCH_FOV_RATIO = 0.44;
const MAX_PITCH_DEG = 82;
const POINTING_UP_PITCH_DEG = 30;
const POINTING_UP_MIN_OFFSET_DEG = 10;
const COMPASS_CAL_MAX_ABS_PITCH_DEG = 68;
const FALLBACK_TIMEOUT_MS = 950;
const DAMPING_RATE = 12;
const SETTLE_EPS_DEG = 0.001;
const EMIT_EPS_DEG = 1e-4;
const HORIZ_SINGULARITY_EPS = 1e-3;
const DEFAULT_VIEWPORT_W = 1280;
const DEFAULT_VIEWPORT_H = 800;
const MIN_FOV_X_DEG = 44;
const MAX_FOV_X_DEG = 165;
const LANDSCAPE_FOV_Y_DEG = 58;
const PORTRAIT_FOV_Y_DEG = 72;

function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function rotZ(rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [c, -s, 0, s, c, 0, 0, 0, 1];
}

function rotX(rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [1, 0, 0, 0, c, -s, 0, s, c];
}

function rotY(rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
}

function mulMat3(a, b) {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

function computeMinPitchDeg(fovYDeg) {
  const safeFovY = Number.isFinite(fovYDeg) && fovYDeg > 0 ? fovYDeg : LANDSCAPE_FOV_Y_DEG;
  return clamp(safeFovY * MIN_PITCH_FOV_RATIO, MIN_PITCH_FLOOR_DEG, MIN_PITCH_CEIL_DEG);
}

function computeFovForViewport(width, height) {
  const w = Number.isFinite(width) && width > 0 ? width : DEFAULT_VIEWPORT_W;
  const h = Number.isFinite(height) && height > 0 ? height : DEFAULT_VIEWPORT_H;
  const aspect = clamp(w / h, 0.35, 4.5);
  // Keep vertical FOV comfortable & stable (~58° on landscape/ultrawide), scaling
  // smoothly up to ~72° on tall portrait phones so vertical screens stay spacious.
  const portraitT = clamp((aspect - 0.45) / (1.35 - 0.45), 0, 1);
  const fovYDeg = lerp(PORTRAIT_FOV_Y_DEG, LANDSCAPE_FOV_Y_DEG, portraitT);
  // Isotropic horizontal FOV (pxPerDegX === pxPerDegY across landscape & ultrawide),
  // clamped to [44°, 165°] for narrow portrait phones and 32:9+ displays.
  const fovXDeg = clamp(fovYDeg * aspect, MIN_FOV_X_DEG, MAX_FOV_X_DEG);
  const minPitchDeg = computeMinPitchDeg(fovYDeg);
  return {
    fovXDeg,
    fovYDeg,
    minPitchDeg,
  };
}

function readWindowViewport() {
  if (typeof window === 'undefined') {
    return { width: DEFAULT_VIEWPORT_W, height: DEFAULT_VIEWPORT_H };
  }
  const w = Number.isFinite(window.innerWidth) && window.innerWidth > 0
    ? window.innerWidth
    : DEFAULT_VIEWPORT_W;
  const h = Number.isFinite(window.innerHeight) && window.innerHeight > 0
    ? window.innerHeight
    : DEFAULT_VIEWPORT_H;
  return { width: w, height: h };
}

function readScreenAngleDeg() {
  if (typeof window === 'undefined') return 0;
  const orientationAngle = window.screen && window.screen.orientation
    ? window.screen.orientation.angle
    : undefined;
  if (Number.isFinite(orientationAngle)) return orientationAngle;
  if (Number.isFinite(window.orientation)) return window.orientation;
  return 0;
}

function hasValidOrientationAngles(event) {
  return Boolean(
    event &&
    Number.isFinite(event.alpha) &&
    Number.isFinite(event.beta) &&
    Number.isFinite(event.gamma)
  );
}

/**
 * Normalize an angle in degrees into [0, 360).
 */
export function normalizeYawDeg(deg) {
  if (!Number.isFinite(deg)) return 0;
  const mod = deg % 360;
  const norm = mod < 0 ? mod + 360 : mod;
  return norm >= 360 || norm === 0 ? 0 : norm;
}

/**
 * Shortest signed angular delta from `fromDeg` to `toDeg`, in (-180, 180].
 */
export function shortestAngleDeltaDeg(fromDeg, toDeg) {
  if (!Number.isFinite(fromDeg) || !Number.isFinite(toDeg)) return 0;
  let delta = normalizeYawDeg(toDeg) - normalizeYawDeg(fromDeg);
  if (delta > 180) delta -= 360;
  else if (delta <= -180) delta += 360;
  return delta === 0 ? 0 : delta;
}

/**
 * Convert W3C DeviceOrientation Euler angles into world-space camera yaw/pitch
 * using R = Rz(alpha) * Rx(beta) * Ry(gamma) * Rz(-screenAngle).
 *
 * Returns { yawDeg, pitchDeg, hasCompass, rawCompassHeading } where:
 * - yawDeg is [0, 360) clockwise from North (0=N, 90=E, 180=S, 270=W)
 * - pitchDeg is clamped to [-12, 82] (0=horizon, +82=zenith)
 * - hasCompass is true when webkitCompassHeading is finite
 * - rawCompassHeading is normalized [0, 360) when hasCompass is true, else null
 */
export function orientationToYawPitch(
  alpha,
  beta,
  gamma,
  screenAngleDeg = 0,
  webkitCompassHeading = null
) {
  const hasCompass = Number.isFinite(webkitCompassHeading);
  const rawCompassHeading = hasCompass ? normalizeYawDeg(webkitCompassHeading) : null;

  if (!Number.isFinite(alpha) || !Number.isFinite(beta) || !Number.isFinite(gamma)) {
    return {
      yawDeg: 0,
      pitchDeg: 0,
      hasCompass,
      rawCompassHeading,
    };
  }

  const a = alpha * DEG_TO_RAD;
  const b = beta * DEG_TO_RAD;
  const g = gamma * DEG_TO_RAD;
  const s = (Number.isFinite(screenAngleDeg) ? screenAngleDeg : 0) * DEG_TO_RAD;

  // Device-to-world (ENU: +X East, +Y North, +Z Up) rotation matrix.
  const R = mulMat3(mulMat3(mulMat3(rotZ(a), rotX(b)), rotY(g)), rotZ(-s));

  // Back-facing camera look vector (0, 0, -1) transformed by R.
  const vx = -R[2];
  const vy = -R[5];
  const vz = -R[8];

  const pitchDeg = clamp(Math.asin(clamp(vz, -1, 1)) * RAD_TO_DEG, RAW_MIN_PITCH_DEG, MAX_PITCH_DEG);

  let yawDeg;
  if (Math.hypot(vx, vy) >= HORIZ_SINGULARITY_EPS) {
    yawDeg = normalizeYawDeg(Math.atan2(vx, vy) * RAD_TO_DEG);
  } else {
    // At exact zenith/nadir, fall back to screen-up vector (0, 1, 0) projected
    // onto the horizontal plane so yaw stays finite and continuous.
    const ux = R[1];
    const uy = R[4];
    if (Math.hypot(ux, uy) >= HORIZ_SINGULARITY_EPS) {
      const sign = vz >= 0 ? -1 : 1;
      yawDeg = normalizeYawDeg(Math.atan2(sign * ux, sign * uy) * RAD_TO_DEG);
    } else {
      yawDeg = 0;
    }
  }

  return {
    yawDeg,
    pitchDeg,
    hasCompass,
    rawCompassHeading,
  };
}

/**
 * Manages live mobile gyroscope/compass orientation tracking with automatic
 * desktop/denied-permission drag-to-look fallback and exponential smoothing.
 */
export class SkyCameraController {
  constructor({ onChange, onStatusChange } = {}) {
    this._onChange = typeof onChange === 'function' ? onChange : null;
    this._onStatusChange = typeof onStatusChange === 'function' ? onStatusChange : null;

    const vp = readWindowViewport();
    this._viewportW = vp.width;
    this._viewportH = vp.height;
    const fov = computeFovForViewport(vp.width, vp.height);
    this._fovXDeg = fov.fovXDeg;
    this._fovYDeg = fov.fovYDeg;
    this._minPitchDeg = fov.minPitchDeg;

    this._active = false;
    this._destroyed = false;
    this._sensorMode = 'off';
    this._permissionState = !this.isSupported()
      ? 'unsupported'
      : this.needsPermission()
        ? 'prompt'
        : 'unknown';

    this._yawDeg = 0;
    this._pitchDeg = this._minPitchDeg;
    this._targetYawDeg = 0;
    this._targetPitchDeg = this._minPitchDeg;

    this._hasCompass = false;
    this._hasAbsoluteOrientation = false;
    this._hasSensorReading = false;
    this._headingOffsetDeg = 0;
    this._hasCompassOffset = false;
    this._userYawBiasDeg = 0;
    this._userPitchBiasDeg = 0;
    this._lastRawYawDeg = 0;
    this._lastRawPitchDeg = 0;
    this._lastCompassTs = 0;
    this._snapNextSensor = false;

    this._fallbackTimer = null;
    this._listenersAttached = false;
    this._resizeAttached = false;
    this._enableSeq = 0;

    this._handleAbsoluteOrientation = (event) => this._onOrientationEvent(event, true);
    this._handleRelativeOrientation = (event) => this._onOrientationEvent(event, false);
    this._handleResize = () => {
      const next = readWindowViewport();
      this.setViewport(next.width, next.height);
    };
  }

  isSupported() {
    return typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
  }

  needsPermission() {
    return (
      this.isSupported() &&
      typeof window.DeviceOrientationEvent?.requestPermission === 'function'
    );
  }

  isActive() {
    return this._active;
  }

  getSensorMode() {
    return this._sensorMode;
  }

  getState() {
    return {
      active: this._active,
      sensorMode: this._sensorMode,
      yawDeg: this._yawDeg,
      pitchDeg: this._pitchDeg,
      minPitchDeg: this._minPitchDeg,
      fovXDeg: this._fovXDeg,
      fovYDeg: this._fovYDeg,
      permissionState: this._permissionState,
      hasCompass: this._hasCompass,
      isPointingUp: this._isPointingUp(this._pitchDeg),
    };
  }

  setViewport(width, height) {
    if (this._applyViewport(width, height)) {
      this._emitChange();
    }
  }

  async enable({ preferGyro = true } = {}) {
    if (this._destroyed) {
      return { ok: false, sensorMode: 'off', reason: 'destroyed' };
    }

    const seq = ++this._enableSeq;
    this._detachOrientationListeners();
    this._clearFallbackTimer();

    // Invoke iOS 13+ permission prompt immediately before any await so the
    // browser's transient user-gesture activation cannot expire.
    if (preferGyro && this.isSupported() && this.needsPermission()) {
      let permissionResult;
      try {
        permissionResult = await window.DeviceOrientationEvent.requestPermission();
      } catch (_err) {
        if (this._destroyed || seq !== this._enableSeq) {
          return { ok: false, sensorMode: 'off', reason: 'cancelled' };
        }
        this._permissionState = 'denied';
        this._syncWindowViewport();
        this._enterDragMode('permission-error');
        return { ok: true, sensorMode: 'drag', reason: 'permission-error' };
      }

      if (this._destroyed || seq !== this._enableSeq) {
        return { ok: false, sensorMode: 'off', reason: 'cancelled' };
      }

      if (permissionResult !== 'granted') {
        this._permissionState = 'denied';
        this._syncWindowViewport();
        this._enterDragMode('permission-denied');
        return { ok: true, sensorMode: 'drag', reason: 'permission-denied' };
      }

      this._permissionState = 'granted';
    }

    this._syncWindowViewport();
    this._resetSensorTracking();

    if (!preferGyro) {
      this._enterDragMode('manual-drag');
      return { ok: true, sensorMode: 'drag', reason: 'manual-drag' };
    }

    if (!this.isSupported()) {
      this._permissionState = 'unsupported';
      this._enterDragMode('unsupported');
      return { ok: true, sensorMode: 'drag', reason: 'unsupported' };
    }

    if (!this.needsPermission()) {
      this._permissionState = 'not-needed';
    }

    this._active = true;
    this._sensorMode = 'gyro';
    this._snapNextSensor = true;

    this._attachResizeListener();
    this._attachOrientationListeners();
    this._startFallbackTimer();

    this._emitStatus('gyro-listening');
    this._emitChange();
    return { ok: true, sensorMode: 'gyro', reason: 'gyro-enabled' };
  }

  disable() {
    this._enableSeq++;
    this._clearFallbackTimer();
    this._detachOrientationListeners();
    this._detachResizeListener();
    this._resetSensorTracking();

    const wasActive = this._active || this._sensorMode !== 'off';
    this._active = false;
    this._sensorMode = 'off';

    if (wasActive) {
      this._emitStatus('disabled');
      this._emitChange();
    }
  }

  recenter() {
    if (this._sensorMode === 'gyro') {
      this._userYawBiasDeg = 0;
      this._userPitchBiasDeg = 0;
      if (this._hasSensorReading) {
        this._targetYawDeg = normalizeYawDeg(this._lastRawYawDeg + this._headingOffsetDeg);
        this._targetPitchDeg = clamp(this._lastRawPitchDeg, this._minPitchDeg, MAX_PITCH_DEG);
      } else {
        this._targetYawDeg = 0;
        this._targetPitchDeg = this._minPitchDeg;
      }
      return;
    }
    this._targetYawDeg = 0;
    this._targetPitchDeg = this._minPitchDeg;
  }

  panByPixels(dx, dy, viewportW, viewportH) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    const hasExplicitViewport =
      Number.isFinite(viewportW) && viewportW > 0 && Number.isFinite(viewportH) && viewportH > 0;
    if (hasExplicitViewport && (viewportW !== this._viewportW || viewportH !== this._viewportH)) {
      this._applyViewport(viewportW, viewportH);
    }
    const vw = hasExplicitViewport ? viewportW : this._viewportW;
    const vh = hasExplicitViewport ? viewportH : this._viewportH;

    // Grab-the-sky drag feel: dragging left turns East (+yaw), dragging down looks up (+pitch).
    // With isotropic FOV (fovXDeg === fovYDeg * (vw / vh)), horizontal & vertical drag stay 1:1.
    const deltaYaw = -(dx / vw) * this._fovXDeg;
    const deltaPitch = (dy / vh) * this._fovYDeg;
    this._snapNextSensor = false;

    if (this._sensorMode === 'gyro') {
      this._userYawBiasDeg = shortestAngleDeltaDeg(0, this._userYawBiasDeg + deltaYaw);
      const currentTargetPitch = clamp(
        this._lastRawPitchDeg + this._userPitchBiasDeg,
        this._minPitchDeg,
        MAX_PITCH_DEG
      );
      const nextPitch = clamp(currentTargetPitch + deltaPitch, this._minPitchDeg, MAX_PITCH_DEG);
      this._userPitchBiasDeg = nextPitch - this._lastRawPitchDeg;
      this._targetYawDeg = normalizeYawDeg(
        this._lastRawYawDeg + this._headingOffsetDeg + this._userYawBiasDeg
      );
      this._targetPitchDeg = nextPitch;
      return;
    }

    this._targetYawDeg = normalizeYawDeg(this._targetYawDeg + deltaYaw);
    this._targetPitchDeg = clamp(this._targetPitchDeg + deltaPitch, this._minPitchDeg, MAX_PITCH_DEG);
  }

  applyDrag(dx, dy, viewportW, viewportH) {
    this.panByPixels(dx, dy, viewportW, viewportH);
  }

  setAngles(yawDeg, pitchDeg, immediate = false) {
    if (Number.isFinite(yawDeg)) {
      this._targetYawDeg = normalizeYawDeg(yawDeg);
    }
    if (Number.isFinite(pitchDeg)) {
      this._targetPitchDeg = clamp(pitchDeg, this._minPitchDeg, MAX_PITCH_DEG);
    }
    this._snapNextSensor = false;

    if (immediate) {
      const prevYaw = this._yawDeg;
      const prevPitch = this._pitchDeg;
      const prevUp = this._isPointingUp(prevPitch);
      this._yawDeg = this._targetYawDeg;
      this._pitchDeg = clamp(this._targetPitchDeg, this._minPitchDeg, MAX_PITCH_DEG);
      const nextUp = this._isPointingUp(this._pitchDeg);
      if (
        Math.abs(shortestAngleDeltaDeg(prevYaw, this._yawDeg)) > EMIT_EPS_DEG ||
        Math.abs(this._pitchDeg - prevPitch) > EMIT_EPS_DEG ||
        prevUp !== nextUp
      ) {
        this._emitChange();
      }
    }
  }

  update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) {
      return this.getState();
    }

    const safeDt = Math.min(dt, 1.0);
    const alpha = 1 - Math.exp(-safeDt * DAMPING_RATE);

    const prevYaw = this._yawDeg;
    const prevPitch = this._pitchDeg;
    const prevUp = this._isPointingUp(prevPitch);

    this._targetPitchDeg = clamp(this._targetPitchDeg, this._minPitchDeg, MAX_PITCH_DEG);

    const yawDelta = shortestAngleDeltaDeg(this._yawDeg, this._targetYawDeg);
    const pitchDelta = this._targetPitchDeg - this._pitchDeg;

    if (Math.abs(yawDelta) < SETTLE_EPS_DEG) {
      this._yawDeg = this._targetYawDeg;
    } else {
      const nextYaw = normalizeYawDeg(this._yawDeg + yawDelta * alpha);
      this._yawDeg = Math.abs(shortestAngleDeltaDeg(nextYaw, this._targetYawDeg)) < SETTLE_EPS_DEG
        ? this._targetYawDeg
        : nextYaw;
    }

    if (Math.abs(pitchDelta) < SETTLE_EPS_DEG) {
      this._pitchDeg = this._targetPitchDeg;
    } else {
      const nextPitch = clamp(this._pitchDeg + pitchDelta * alpha, this._minPitchDeg, MAX_PITCH_DEG);
      this._pitchDeg = Math.abs(this._targetPitchDeg - nextPitch) < SETTLE_EPS_DEG
        ? this._targetPitchDeg
        : nextPitch;
    }

    const nextUp = this._isPointingUp(this._pitchDeg);
    const changed =
      Math.abs(shortestAngleDeltaDeg(prevYaw, this._yawDeg)) > EMIT_EPS_DEG ||
      Math.abs(this._pitchDeg - prevPitch) > EMIT_EPS_DEG ||
      prevUp !== nextUp;

    const state = this.getState();
    if (changed) {
      this._emitChange(state);
    }
    return state;
  }

  destroy() {
    this._destroyed = true;
    this._enableSeq++;
    this._clearFallbackTimer();
    this._detachOrientationListeners();
    this._detachResizeListener();
    this._resetSensorTracking();
    this._active = false;
    this._sensorMode = 'off';
    this._onChange = null;
    this._onStatusChange = null;
  }

  _isPointingUp(pitchDeg) {
    return pitchDeg >= Math.max(POINTING_UP_PITCH_DEG, this._minPitchDeg + POINTING_UP_MIN_OFFSET_DEG);
  }

  _syncWindowViewport() {
    if (
      typeof window !== 'undefined' &&
      Number.isFinite(window.innerWidth) &&
      window.innerWidth > 0 &&
      Number.isFinite(window.innerHeight) &&
      window.innerHeight > 0
    ) {
      this._applyViewport(window.innerWidth, window.innerHeight);
    }
  }

  _applyViewport(width, height) {
    if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
      return false;
    }
    this._viewportW = width;
    this._viewportH = height;

    const prevFovX = this._fovXDeg;
    const prevFovY = this._fovYDeg;
    const prevMinPitch = this._minPitchDeg;
    const prevPitch = this._pitchDeg;
    const prevUp = this._isPointingUp(prevPitch);

    const next = computeFovForViewport(width, height);
    this._fovXDeg = next.fovXDeg;
    this._fovYDeg = next.fovYDeg;
    this._minPitchDeg = next.minPitchDeg;

    const wasAtMinTarget = Math.abs(this._targetPitchDeg - prevMinPitch) <= 0.5;
    const wasAtMinPitch = Math.abs(this._pitchDeg - prevMinPitch) <= 0.5;

    if (wasAtMinTarget && this._sensorMode !== 'gyro') {
      this._targetPitchDeg = this._minPitchDeg;
    } else {
      this._targetPitchDeg = clamp(this._targetPitchDeg, this._minPitchDeg, MAX_PITCH_DEG);
    }

    if (wasAtMinPitch && this._sensorMode !== 'gyro') {
      this._pitchDeg = this._minPitchDeg;
    } else {
      this._pitchDeg = clamp(this._pitchDeg, this._minPitchDeg, MAX_PITCH_DEG);
    }

    const nextUp = this._isPointingUp(this._pitchDeg);
    return (
      Math.abs(this._fovXDeg - prevFovX) > EMIT_EPS_DEG ||
      Math.abs(this._fovYDeg - prevFovY) > EMIT_EPS_DEG ||
      Math.abs(this._minPitchDeg - prevMinPitch) > EMIT_EPS_DEG ||
      Math.abs(this._pitchDeg - prevPitch) > EMIT_EPS_DEG ||
      prevUp !== nextUp
    );
  }

  _resetSensorTracking() {
    this._hasCompass = false;
    this._hasAbsoluteOrientation = false;
    this._hasSensorReading = false;
    this._headingOffsetDeg = 0;
    this._hasCompassOffset = false;
    this._userYawBiasDeg = 0;
    this._userPitchBiasDeg = 0;
    this._lastRawYawDeg = 0;
    this._lastRawPitchDeg = 0;
    this._lastCompassTs = 0;
    this._snapNextSensor = false;
  }

  _enterDragMode(reason) {
    this._clearFallbackTimer();
    this._detachOrientationListeners();
    this._attachResizeListener();
    this._active = true;
    this._sensorMode = 'drag';
    this._snapNextSensor = false;
    this._targetPitchDeg = clamp(this._targetPitchDeg, this._minPitchDeg, MAX_PITCH_DEG);
    this._pitchDeg = clamp(this._pitchDeg, this._minPitchDeg, MAX_PITCH_DEG);
    this._emitStatus(reason);
    this._emitChange();
  }

  _attachOrientationListeners() {
    if (this._listenersAttached || typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
      return;
    }
    window.addEventListener('deviceorientationabsolute', this._handleAbsoluteOrientation, true);
    window.addEventListener('deviceorientation', this._handleRelativeOrientation, true);
    this._listenersAttached = true;
  }

  _detachOrientationListeners() {
    if (!this._listenersAttached || typeof window === 'undefined' || typeof window.removeEventListener !== 'function') {
      this._listenersAttached = false;
      return;
    }
    window.removeEventListener('deviceorientationabsolute', this._handleAbsoluteOrientation, true);
    window.removeEventListener('deviceorientation', this._handleRelativeOrientation, true);
    this._listenersAttached = false;
  }

  _attachResizeListener() {
    if (this._resizeAttached || typeof window === 'undefined' || typeof window.addEventListener !== 'function') {
      return;
    }
    window.addEventListener('resize', this._handleResize);
    this._resizeAttached = true;
  }

  _detachResizeListener() {
    if (!this._resizeAttached || typeof window === 'undefined' || typeof window.removeEventListener !== 'function') {
      this._resizeAttached = false;
      return;
    }
    window.removeEventListener('resize', this._handleResize);
    this._resizeAttached = false;
  }

  _startFallbackTimer() {
    this._clearFallbackTimer();
    this._fallbackTimer = setTimeout(() => {
      this._fallbackTimer = null;
      if (this._destroyed || !this._active || this._sensorMode !== 'gyro' || this._hasSensorReading) {
        return;
      }
      this._enterDragMode('sensor-timeout');
    }, FALLBACK_TIMEOUT_MS);
  }

  _clearFallbackTimer() {
    if (this._fallbackTimer !== null) {
      clearTimeout(this._fallbackTimer);
      this._fallbackTimer = null;
    }
  }

  _onOrientationEvent(event, isAbsoluteEvent) {
    if (this._destroyed || !this._active || this._sensorMode !== 'gyro') return;
    if (!hasValidOrientationAngles(event)) return;

    const isAbsolute = isAbsoluteEvent || event.absolute === true;
    // Once true-North absolute orientation arrives, ignore relative fallback events.
    if (!isAbsolute && this._hasAbsoluteOrientation) return;

    const sample = orientationToYawPitch(
      event.alpha,
      event.beta,
      event.gamma,
      readScreenAngleDeg(),
      event.webkitCompassHeading
    );

    const firstReading = !this._hasSensorReading;
    this._hasSensorReading = true;
    this._clearFallbackTimer();

    if (isAbsolute) {
      this._hasAbsoluteOrientation = true;
      this._hasCompass = true;
      this._headingOffsetDeg = 0;
      this._hasCompassOffset = false;
    } else if (sample.hasCompass) {
      const accuracyInvalid =
        Number.isFinite(event.webkitCompassAccuracy) && event.webkitCompassAccuracy < 0;
      if (!accuracyInvalid) {
        this._hasCompass = true;
        if (Math.abs(sample.pitchDeg) < COMPASS_CAL_MAX_ABS_PITCH_DEG) {
          const desiredOffset = shortestAngleDeltaDeg(sample.yawDeg, sample.rawCompassHeading);
          const now = Date.now();
          if (!this._hasCompassOffset) {
            this._headingOffsetDeg = desiredOffset;
            this._hasCompassOffset = true;
            this._lastCompassTs = now;
          } else {
            const sampleDt = this._lastCompassTs > 0 ? Math.max(0, (now - this._lastCompassTs) / 1000) : 0;
            this._lastCompassTs = now;
            const blend = sampleDt > 0 ? clamp(1 - Math.exp(-sampleDt * 2.5), 0.04, 0.35) : 0.15;
            this._headingOffsetDeg = shortestAngleDeltaDeg(
              0,
              this._headingOffsetDeg + shortestAngleDeltaDeg(this._headingOffsetDeg, desiredOffset) * blend
            );
          }
        }
      }
    }

    this._lastRawYawDeg = sample.yawDeg;
    this._lastRawPitchDeg = sample.pitchDeg;
    this._targetYawDeg = normalizeYawDeg(
      sample.yawDeg + this._headingOffsetDeg + this._userYawBiasDeg
    );
    this._targetPitchDeg = clamp(
      sample.pitchDeg + this._userPitchBiasDeg,
      this._minPitchDeg,
      MAX_PITCH_DEG
    );

    if (firstReading) {
      if (this._snapNextSensor) {
        this._snapNextSensor = false;
        this._yawDeg = this._targetYawDeg;
        this._pitchDeg = this._targetPitchDeg;
      }
      this._emitStatus(isAbsolute ? 'gyro-absolute' : 'gyro-active');
      this._emitChange();
    }
  }

  _emitChange(state = this.getState()) {
    if (this._onChange) {
      this._onChange(state);
    }
  }

  _emitStatus(reason) {
    if (this._onStatusChange) {
      this._onStatusChange(this._sensorMode, reason, this.getState());
    }
  }
}
