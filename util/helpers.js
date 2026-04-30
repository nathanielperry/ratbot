export function construct(proto, object) {
    return Object.assign(Object.create(proto), object);
}

export function randInt(max) {
    return Math.floor(Math.random() * Math.floor(max));
}

export function setDefaults(options, defaults) {
    return { ...defaults, ...options };
}

export function constrainInt(min, max, int) {
    return Math.floor(Math.max(min, Math.min(int, max)));
}
