// ─── SMOOTH EXACT-TIME MOTION SYSTEM ────────────────────────────────────────
// GPU-composited transform & opacity curves calibrated for 60–120 Hz displays.
// Zero sluggish drag, zero overshoot jitter — crisp start, effortless settle.

export const EASE_GLIDE = [0.22, 1, 0.36, 1];
export const EASE_SNAPPY = [0.2, 0, 0, 1];
export const EASE_EXIT = [0.4, 0, 1, 1];

// Exact-time durations (seconds)
export const DURATION = {
    instant: 0.12,
    fast: 0.16,
    base: 0.22,
    page: 0.24,
    enter: 0.32,
};

// --- Spring Presets (tightly damped, no mushy bounce) ---
export const springFast = {
    type: "spring",
    stiffness: 460,
    damping: 36,
    mass: 0.65,
};

export const springPill = {
    type: "spring",
    stiffness: 420,
    damping: 34,
    mass: 0.7,
};

export const springSmooth = {
    type: "spring",
    stiffness: 320,
    damping: 30,
    mass: 0.8,
};

// --- Page & Route Variants ---
export const pageVariants = {
    initial: {
        opacity: 0,
        y: 8,
    },
    animate: {
        opacity: 1,
        y: 0,
        transition: {
            duration: DURATION.page,
            ease: EASE_GLIDE,
        },
    },
    exit: {
        opacity: 0,
        y: -4,
        transition: {
            duration: DURATION.instant,
            ease: EASE_EXIT,
        },
    },
};

export const slideInRight = {
    initial: { opacity: 0, x: 14 },
    animate: { opacity: 1, x: 0, transition: { duration: DURATION.base, ease: EASE_GLIDE } },
    exit: { opacity: 0, x: -10, transition: { duration: DURATION.fast, ease: EASE_EXIT } },
};

export const slideInLeft = {
    initial: { opacity: 0, x: -14 },
    animate: { opacity: 1, x: 0, transition: { duration: DURATION.base, ease: EASE_GLIDE } },
    exit: { opacity: 0, x: 10, transition: { duration: DURATION.fast, ease: EASE_EXIT } },
};

// Stagger Container (tight, cohesive arrival)
export const containerStagger = (staggerDelay = 0.035) => ({
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: {
            staggerChildren: staggerDelay,
            delayChildren: 0.02,
            ease: EASE_GLIDE,
        },
    },
});

// Item Fade Up
export const itemFadeUp = {
    hidden: { opacity: 0, y: 10 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: DURATION.enter,
            ease: EASE_GLIDE,
        },
    },
};

// Simple Fade In
export const fadeIn = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { duration: DURATION.base, ease: EASE_GLIDE },
    },
};

// Slide Up
export const slideUp = {
    hidden: { opacity: 0, y: 12 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: DURATION.enter, ease: EASE_GLIDE },
    },
};

// Hover / Tap Feedback (micro-scale, instant response)
export const hoverScale = {
    y: -2,
    transition: { duration: DURATION.fast, ease: EASE_GLIDE },
};

export const tapScale = {
    scale: 0.975,
    transition: { duration: DURATION.instant, ease: EASE_SNAPPY },
};
