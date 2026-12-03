/**
 * Library of simple functions for use in all other modules.
 * This libary should be clean and not depend on any other modules.
 */

/**
   Find the first x in `values` that's larger than `cur`.
   Cycle to first value if no larger value is found.
   `values` should be sorted in ascending order.
 */
export function findNext(cur, values, slack = 0) {
    for (let i = 0; i < values.length; i++) {
        let x = values[i];
        if (cur < x) {
            if (x - cur < slack) {
                // Consider `cur` practically equal to `x`
                continue;
            } else {
                return x;
            }
        }
    }
    return values[0]; // cycle
}

export function findPrev(cur, values, slack = 0) {
    let i = 0;
    for (;i < values.length; i++) {
        let x = values[i];
        if (x + slack >= cur) {
            break;
        }
    }
    let target_i = i - 1;
    if (target_i < 0) {
        target_i = values.length - 1;
    }

    return values[target_i];
}

export function arrayEqual(a, b) {
    if (a === b)
        return true;
    if (!a || !b)
        return false;
    if (a.length !== b.length)
        return false;
    for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i])
            return false;
    }
    return true;
}

/** Is the floating point numbers equal enough */
export function eq(a, b, epsilon = 0.00000001) {
    return Math.abs(a - b) < epsilon;
}

export function swap(array, i, j) {
    let temp = array[i];
    array[i] = array[j];
    array[j] = temp;
}

export function in_bounds(array, i) {
    return i >= 0 && i < array.length;
}

export function indent(level, str) {
    let blank = "";
    for (let i = 0; i < level; i++) {
        blank += "  ";
    }
    return blank + str;
}

export function sum(array) {
    return array.reduce((a, b) => a + b, 0);
}

export function zip(...as) {
    let r = [];
    let minLength = Math.min(...as.map(x => x.length));
    for (let i = 0; i < minLength; i++) {
        r.push(as.map(a => a[i]));
    }
    return r;
}

/**
 * Resolve the state of an actor coordinate that an animation was supposed to
 * bring to `target`.
 *
 * A live transition means the animation is still in flight, so the caller must
 * not settle yet: the transition's completion callback owns that job. With no
 * transition, a value that still differs from `target` is stranded (the
 * animation was interrupted, its transition was removed without firing
 * `onComplete`, or the actor never moved), and must be snapped or the actor
 * can stay off-target forever.
 *
 * Pure function, no Clutter dependency, so it is unit-tested in plain gjs.
 *
 * @param {number} current   Current coordinate (may be NaN).
 * @param {number} target    Coordinate the animation should have ended at.
 * @param {boolean} transitioning  Whether a transition is animating it now.
 * @param {number} [epsilon=0.5]  Sub-pixel tolerance for "already settled".
 * @returns {{blocked: boolean, changed: boolean, value: number}} `blocked`
 *   when a transition is running, otherwise `changed` says whether `value`
 *   differs meaningfully from `current` and should be assigned.
 */
export function settleCoordinate(current, target, transitioning, epsilon = 0.5) {
    if (transitioning) {
        return { blocked: true, changed: false, value: current };
    }
    // NaN fails every comparison, so it is deliberately reported as changed.
    const changed = !(Math.abs(current - target) <= Math.max(0, epsilon));
    return { blocked: false, changed, value: target };
}

/**
 * Stage x for the live window-switcher's preview clone.
 *
 * `ensuredX` is expressed in Space coordinates. A Space is anchored on the
 * monitors bounding box in span mode, but on its own monitor otherwise. The
 * preview must be rebased with the *same* origin: using `monitor.x` in span
 * mode adds the primary-monitor offset on top of an already span-relative x
 * (e.g. a window on a primary at x=1920 is moved another 1920px right, often
 * off-screen). The live switcher later copies this x onto the real
 * WindowActor, which is why the window itself disappeared while only the
 * PaperWM selection overlay stayed behind.
 *
 * @param {number} ensuredX Window x in Space coordinates.
 * @param {boolean} spanAllMonitors Whether Spaces span every monitor.
 * @param {{x: number}|null} boundingBox Monitors bounding box (span origin).
 * @param {{x: number}|null} monitor Space monitor (non-span origin).
 * @param {number} frameX Meta.Window frame x in stage coordinates.
 * @param {number} actorX WindowActor x in stage coordinates.
 * @returns {number} Stage x for the preview clone.
 */
export function previewCloneX(
    ensuredX,
    spanAllMonitors,
    boundingBox,
    monitor,
    frameX,
    actorX
) {
    const originX = spanAllMonitors
        ? boundingBox?.x ?? 0
        : monitor?.x ?? 0;
    return ensuredX + originX - (frameX - actorX);
}

/**
 * Compute the usable rectangle for a horizontal strip spanning several
 * monitors, relative to `boundingBox` origin.
 *
 * Horizontally the strip is the union of `workAreas`. Vertically it is their
 * intersection when one exists, so a top/bottom panel or dock on any monitor
 * is never overlapped. When the monitors have no common vertical band (e.g.
 * vertically stacked outputs), the union is used instead of returning an
 * empty area; a horizontal strip cannot avoid every panel in that layout.
 *
 * @param {{x: number, y: number, width: number, height: number}} boundingBox
 *   Bounding box of all monitors, in stage coordinates.
 * @param {Array<{x: number, y: number, width: number, height: number}>} workAreas
 *   Per-monitor work areas, in stage coordinates. Missing entries are ignored.
 * @param {number} [verticalMargin=0]
 * @param {number} [verticalMarginBottom=0]
 * @returns {{x: number, y: number, width: number, height: number}}
 */
export function computeSpanWorkArea(
    boundingBox,
    workAreas,
    verticalMargin = 0,
    verticalMarginBottom = 0
) {
    let minX = Infinity, maxRight = -Infinity;
    let unionTop = Infinity, unionBottom = -Infinity;
    let commonTop = -Infinity, commonBottom = Infinity;
    let count = 0;
    for (let wa of workAreas) {
        if (!wa) {
            continue;
        }
        count++;
        if (wa.x < minX) minX = wa.x;
        if (wa.x + wa.width > maxRight) maxRight = wa.x + wa.width;
        if (wa.y < unionTop) unionTop = wa.y;
        if (wa.y + wa.height > unionBottom) unionBottom = wa.y + wa.height;
        if (wa.y > commonTop) commonTop = wa.y;
        if (wa.y + wa.height < commonBottom) commonBottom = wa.y + wa.height;
    }
    if (count === 0) {
        return {
            x: 0,
            y: verticalMargin,
            width: boundingBox.width,
            height: Math.max(0, boundingBox.height - verticalMargin - verticalMarginBottom),
        };
    }
    const hasCommonBand = commonBottom > commonTop;
    const top = hasCommonBand ? commonTop : unionTop;
    const bottom = hasCommonBand ? commonBottom : unionBottom;
    return {
        x: minX - boundingBox.x,
        y: top - boundingBox.y + verticalMargin,
        width: maxRight - minX,
        height: Math.max(0, bottom - top - verticalMargin - verticalMarginBottom),
    };
}

/**
 * Decide whether a grab that Mutter reported as ended should be torn down.
 *
 * PaperWM intentionally keeps its own grab alive after a `grab-op-end` while
 * the pointer button is still held: it calls `end_grab_op()` itself on older
 * GNOME versions, and during drag-and-drop it owns the pointer until the drop.
 * A client-side drag (e.g. tearing a Brave tab into a new window) can swallow
 * the `button-release-event` that normally ends PaperWM's grab, leaving
 * `inGrab`/`navigating` stuck and the real window actors hidden. Once the
 * button is up the drag is over, so the grab must be ended here instead.
 *
 * @param {{claimed: boolean, mods: number, primaryButtonMask: number}} state
 * @returns {boolean} true when the grab should be ended
 */
export function shouldEndGrab({ claimed = false, mods = 0, primaryButtonMask = 0 } = {}) {
    return !claimed || !(mods & primaryButtonMask);
}
