// Natural Earth 1:10m Admin 0 map units, version 5.1.1 (public domain).
function findCountryAtPoint(features, latitude, longitude) {
    const x = ((Number(longitude) + 180) % 360 + 360) % 360 - 180;
    const y = Number(latitude);

    function inRing(ring) {
        let inside = false;
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const [xi, yi] = ring[i];
            const [xj, yj] = ring[j];
            const cross = (x - xi) * (yj - yi) - (y - yi) * (xj - xi);
            if (Math.abs(cross) < 1e-10 && x >= Math.min(xi, xj) && x <= Math.max(xi, xj) &&
                y >= Math.min(yi, yj) && y <= Math.max(yi, yj)) return true;
            if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) {
                inside = !inside;
            }
        }
        return inside;
    }

    const feature = features.find(({ properties, geometry }) => {
        if (!/^[A-Z]{2}$/.test(properties.code)) return false;
        const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
        return polygons.some(polygon => inRing(polygon[0]) && !polygon.slice(1).some(inRing));
    });
    if (!feature) return null;

    const code = feature.properties.code;
    const name = new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || feature.properties.name;
    return { code, name };
}

if (typeof module !== 'undefined') module.exports = { findCountryAtPoint };
