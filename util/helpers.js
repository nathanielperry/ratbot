module.exports = {
    construct(proto, object) {
        return Object.assign(Object.create(proto), object);
    },
    
    randInt(max) {
        return Math.floor(Math.random() * Math.floor(max));
    },
    
    constrainInt(num, min, max) {
        return Math.min(Math.max(parseInt(num), min), max);
    },
}
