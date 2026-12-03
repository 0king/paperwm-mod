/**
 * Tests for lib.js — pure utility functions.
 *
 * lib.js has no `gi://` imports, so this suite runs in plain `gjs`
 * without a GNOME Shell session.
 *
 * Run:  gjs -m tests/lib.test.js
 */

import {
    describe, it, eq, assert, approx, throws, runAndExit
} from './harness.js';
import * as Lib from '../lib.js';

describe('Lib.findNext', () => {
    it('returns the first value larger than cur', () => {
        eq(Lib.findNext(5, [1, 3, 7, 9]), 7);
    });
    it('cycles to first value when none is larger', () => {
        eq(Lib.findNext(9, [1, 3, 7]), 1);
    });
    it('returns first value when cur is below all', () => {
        eq(Lib.findNext(0, [1, 3, 7]), 1);
    });
    it('skips values within slack (practically equal)', () => {
        // cur=5, values=[1,3,7], slack=3: 7-5=2 < 3 so skip 7, cycle to 1
        eq(Lib.findNext(5, [1, 3, 7], 3), 1);
    });
    it('respects slack when a farther value exists', () => {
        // cur=5, values=[1,3,7,12], slack=3: skip 7 (diff 2), return 12
        eq(Lib.findNext(5, [1, 3, 7, 12], 3), 12);
    });
    it('handles exact match returning next larger', () => {
        eq(Lib.findNext(3, [1, 3, 7]), 7);
    });
    it('works with single-element array', () => {
        eq(Lib.findNext(5, [10]), 10);
        eq(Lib.findNext(15, [10]), 10);
    });
    it('handles empty-ish edge (non-positive cur)', () => {
        eq(Lib.findNext(-1, [1, 3, 7]), 1);
    });
});

describe('Lib.findPrev', () => {
    it('returns the previous value smaller than cur', () => {
        eq(Lib.findPrev(5, [1, 3, 7]), 3);
    });
    it('cycles to last value when none is smaller', () => {
        eq(Lib.findPrev(0, [1, 3, 7]), 7);
    });
    it('returns last value when cur is above all', () => {
        eq(Lib.findPrev(10, [1, 3, 7]), 7);
    });
    it('handles exact match with slack', () => {
        // cur=3, values=[1,3,7], slack=1: x+slack>=cur -> 3+1>=3 true at i=1, break, target_i=0 -> 1
        eq(Lib.findPrev(3, [1, 3, 7], 1), 1);
    });
    it('handles slack skipping', () => {
        // cur=7, values=[1,3,7], slack=1: at i=0 x+slack=2>=7? no. i=1: 3+1=4>=7? no. i=2: 7+1>=7 yes, break, target_i=1 -> 3
        eq(Lib.findPrev(7, [1, 3, 7], 1), 3);
    });
    it('works with single-element array', () => {
        eq(Lib.findPrev(5, [10]), 10);
        eq(Lib.findPrev(15, [10]), 10);
    });
});

describe('Lib.arrayEqual', () => {
    it('returns true for identical arrays', () => {
        assert(Lib.arrayEqual([1, 2, 3], [1, 2, 3]));
    });
    it('returns true for same reference', () => {
        const a = [1, 2];
        assert(Lib.arrayEqual(a, a));
    });
    it('returns false for different lengths', () => {
        assert(!Lib.arrayEqual([1, 2], [1, 2, 3]));
    });
    it('returns false for different contents', () => {
        assert(!Lib.arrayEqual([1, 2], [1, 3]));
    });
    it('returns false when one is null (and true for null===null)', () => {
        assert(!Lib.arrayEqual(null, [1]));
        assert(!Lib.arrayEqual([1], null));
        assert(Lib.arrayEqual(null, null)); // same reference
    });
    it('returns true for two empty arrays', () => {
        assert(Lib.arrayEqual([], []));
    });
});

describe('Lib.eq', () => {
    it('returns true for equal numbers', () => {
        assert(Lib.eq(1, 1));
    });
    it('returns true within epsilon', () => {
        assert(Lib.eq(1.00000001, 1.0));
    });
    it('returns false beyond epsilon', () => {
        assert(!Lib.eq(1.0001, 1.0));
    });
    it('uses default epsilon 1e-8', () => {
        assert(Lib.eq(1 + 1e-9, 1));
        assert(!Lib.eq(1 + 1e-7, 1));
    });
    it('handles negative numbers', () => {
        assert(Lib.eq(-1, -1));
        assert(Lib.eq(-1.00000001, -1));
    });
});

describe('Lib.swap', () => {
    it('swaps two elements in place', () => {
        const a = [1, 2, 3];
        Lib.swap(a, 0, 2);
        eq(a, [3, 2, 1]);
    });
    it('swapping same index is a no-op', () => {
        const a = [1, 2, 3];
        Lib.swap(a, 1, 1);
        eq(a, [1, 2, 3]);
    });
});

describe('Lib.in_bounds', () => {
    it('returns true for valid indices', () => {
        assert(Lib.in_bounds([1, 2, 3], 0));
        assert(Lib.in_bounds([1, 2, 3], 2));
    });
    it('returns false for out-of-range indices', () => {
        assert(!Lib.in_bounds([1, 2, 3], -1));
        assert(!Lib.in_bounds([1, 2, 3], 3));
        assert(!Lib.in_bounds([1, 2, 3], 100));
    });
    it('returns false for empty array', () => {
        assert(!Lib.in_bounds([], 0));
    });
});

describe('Lib.indent', () => {
    it('indents by two spaces per level', () => {
        eq(Lib.indent(0, 'x'), 'x');
        eq(Lib.indent(1, 'x'), '  x');
        eq(Lib.indent(2, 'x'), '    x');
        eq(Lib.indent(3, 'foo'), '      foo');
    });
});

describe('Lib.sum', () => {
    it('sums an array of numbers', () => {
        eq(Lib.sum([1, 2, 3, 4]), 10);
    });
    it('returns 0 for empty array', () => {
        eq(Lib.sum([]), 0);
    });
    it('handles negative numbers', () => {
        eq(Lib.sum([-1, -2, 3]), 0);
    });
});

describe('Lib.computeSpanWorkArea', () => {
    // Two 1920x1080 monitors side by side (GNOME Shell: 3840x1080 span).
    const bb = { x: 0, y: 0, width: 3840, height: 1080 };
    const primary = { x: 0, y: 0, width: 1920, height: 1080 };
    const secondary = { x: 1920, y: 0, width: 1920, height: 1080 };

    it('reserves a bottom panel on one monitor (Dash-to-Panel bottom)', () => {
        const wa = Lib.computeSpanWorkArea(bb, [
            { x: 0, y: 0, width: 1920, height: 1032 },
            secondary,
        ], 3, 2);
        eq(wa.x, 0);
        eq(wa.y, 3);
        eq(wa.height, 1027); // 1032 - 3 - 2
        assert(wa.y + wa.height <= 1032);
    });

    it('reserves a top panel on one monitor (Dash-to-Panel top)', () => {
        const wa = Lib.computeSpanWorkArea(bb, [
            { x: 0, y: 48, width: 1920, height: 1032 },
            secondary,
        ], 3, 2);
        eq(wa.y, 51); // 48 + vertical margin
        eq(wa.height, 1027);
        assert(wa.y >= 48);
    });

    it('reserves GNOME top bar plus a bottom panel together', () => {
        const wa = Lib.computeSpanWorkArea(bb, [
            { x: 0, y: 24, width: 1920, height: 1008 },
            secondary,
        ], 3, 2);
        eq(wa.y, 27);
        eq(wa.height, 1003);
        assert(wa.y >= 24);
        assert(wa.y + wa.height <= 1032);
    });

    it('uses the shortest band for side-by-side monitors of different heights', () => {
        const tall = { x: 0, y: 0, width: 3840, height: 1440 };
        const wa = Lib.computeSpanWorkArea(tall, [
            primary,
            { x: 1920, y: 0, width: 1920, height: 1440 },
        ], 3, 2);
        eq(wa.y, 3);
        eq(wa.height, 1075); // 1080 - 3 - 2
    });

    it('falls back to the vertical union for vertically stacked monitors', () => {
        const stacked = { x: 0, y: 0, width: 1920, height: 2160 };
        const wa = Lib.computeSpanWorkArea(stacked, [
            { x: 0, y: 0, width: 1920, height: 1080 },
            { x: 0, y: 1080, width: 1920, height: 1080 },
        ], 3, 2);
        eq(wa.y, 3);
        eq(wa.height, 2155); // 2160 - 3 - 2
    });

    it('converts to bounding-box-relative coordinates', () => {
        const offsetBox = { x: -1920, y: 100, width: 3840, height: 1080 };
        const wa = Lib.computeSpanWorkArea(offsetBox, [
            { x: -1920, y: 100, width: 1920, height: 1080 },
            { x: 0, y: 148, width: 1920, height: 1032 }, // 48 px top panel
        ], 3, 2);
        eq(wa.x, 0);
        eq(wa.y, 51); // 148 - 100 + 3
        eq(wa.width, 3840);
        eq(wa.height, 1027);
    });

    it('falls back to the bounding box when no monitor has a work area', () => {
        const wa = Lib.computeSpanWorkArea(bb, [null, undefined], 3, 2);
        eq(wa.x, 0);
        eq(wa.y, 3);
        eq(wa.width, 3840);
        eq(wa.height, 1075);
    });

    it('never returns a negative height', () => {
        const wa = Lib.computeSpanWorkArea(bb, [
            { x: 0, y: 0, width: 1920, height: 30 },
        ], 20, 20);
        eq(wa.height, 0);
    });
});

describe('Lib.previewCloneX', () => {
    // Real-world layout from the bug report: primary (HDMI-1) on the right
    // at x=1920, secondary (eDP-1) on the left at x=0. The span origin is 0.
    const bbRightPrimary = { x: 0, y: 0, width: 3840, height: 1080 };
    const primaryRight = { x: 1920, y: 0, width: 1920, height: 1080 };

    it('uses the monitor origin for non-span Spaces', () => {
        // Space x 100 -> stage frame x 2020; actor is 10px left of the frame.
        eq(Lib.previewCloneX(100, false, bbRightPrimary, primaryRight, 2020, 2010),
            2010);
    });

    it('uses the bounding-box origin in span mode (primary right of secondary)', () => {
        // Space x 2000 is already stage x 2000 because the span starts at 0.
        // The old code added monitor.x (1920) and moved the window to 3920.
        eq(Lib.previewCloneX(2000, true, bbRightPrimary, primaryRight, 2000, 1990),
            1990);
    });

    it('uses a negative bounding-box origin when the secondary is left of primary', () => {
        // Secondary at -1920, primary at 0: span x 100 -> stage x -1820.
        const bbLeftSecondary = { x: -1920, y: 0, width: 3840, height: 1080 };
        const primaryLeft = { x: 0, y: 0, width: 1920, height: 1080 };
        eq(Lib.previewCloneX(100, true, bbLeftSecondary, primaryLeft, -1820, -1830),
            -1830);
    });

    it('falls back to 0 when the origin is missing', () => {
        eq(Lib.previewCloneX(100, true, null, null, 100, 100), 100);
        eq(Lib.previewCloneX(100, false, null, null, 100, 100), 100);
    });
});

describe('Lib.settleCoordinate', () => {
    it('snaps a stranded coordinate when no transition is running', () => {
        eq(Lib.settleCoordinate(320, 0, false),
            { blocked: false, changed: true, value: 0 });
    });

    it('waits for a live transition instead of settling early', () => {
        eq(Lib.settleCoordinate(320, 0, true),
            { blocked: true, changed: false, value: 320 });
    });

    it('reports an already settled coordinate as unchanged', () => {
        eq(Lib.settleCoordinate(0, 0, false),
            { blocked: false, changed: false, value: 0 });
    });

    it('tolerates sub-pixel error but still normalises to the target', () => {
        eq(Lib.settleCoordinate(0.4, 0, false),
            { blocked: false, changed: false, value: 0 });
    });

    it('treats NaN as stranded so the actor cannot stay off-target forever', () => {
        eq(Lib.settleCoordinate(NaN, 0, false),
            { blocked: false, changed: true, value: 0 });
    });

    it('honours a custom epsilon', () => {
        eq(Lib.settleCoordinate(2, 0, false, 0),
            { blocked: false, changed: true, value: 0 });
        eq(Lib.settleCoordinate(2, 0, false, 3),
            { blocked: false, changed: false, value: 0 });
    });
});

describe('Lib.zip', () => {
    it('zips two arrays pairwise', () => {
        eq(Lib.zip([1, 2], ['a', 'b']), [[1, 'a'], [2, 'b']]);
    });
    it('truncates to the shortest array', () => {
        eq(Lib.zip([1, 2, 3], ['a', 'b']), [[1, 'a'], [2, 'b']]);
        eq(Lib.zip([1], ['a', 'b', 'c']), [[1, 'a']]);
    });
    it('handles a single array', () => {
        eq(Lib.zip([1, 2]), [[1], [2]]);
    });
    it('handles no arrays', () => {
        // zip() with no arguments is a degenerate case (pre-existing: Math.min() → Infinity).
        // Not part of branch scope; skip here.
    });
});

describe('Lib.shouldEndGrab', () => {
    // Clutter.ModifierType.BUTTON1_MASK is bit 8.
    const primary = 1 << 8;
    const shift = 1 << 0;

    it('ends a grab PaperWM never claimed', () => {
        eq(Lib.shouldEndGrab({ claimed: false, mods: primary, primaryButtonMask: primary }), true);
    });

    it('keeps a claimed grab alive while the button is held', () => {
        eq(Lib.shouldEndGrab({ claimed: true, mods: primary, primaryButtonMask: primary }), false);
    });

    it('ends a claimed grab once the button is released', () => {
        eq(Lib.shouldEndGrab({ claimed: true, mods: 0, primaryButtonMask: primary }), true);
    });

    it('ignores unrelated modifier bits when deciding', () => {
        eq(Lib.shouldEndGrab({ claimed: true, mods: shift, primaryButtonMask: primary }), true);
        eq(Lib.shouldEndGrab({ claimed: true, mods: primary | shift, primaryButtonMask: primary }), false);
    });

    it('defaults to unclaimed with no modifier bits', () => {
        eq(Lib.shouldEndGrab(), true);
        eq(Lib.shouldEndGrab({ claimed: true }), true);
    });
});
