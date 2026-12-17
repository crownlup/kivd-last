var KEC_TIER_STYLES = {
    nonbrt: {
        fill: new ol.style.Fill({ color: 'rgba(217, 119, 6, 0.12)' }),
        stroke: new ol.style.Stroke({ color: 'rgba(180, 83, 9, 0.72)', lineDash: [4, 3], width: 1.25 }),
        labelColor: '#92400E'
    },
    limited: {
        fill: new ol.style.Fill({ color: 'rgba(56, 189, 248, 0.08)' }),
        stroke: new ol.style.Stroke({ color: 'rgba(71, 85, 105, 0.55)', lineDash: [4, 3], width: 1.05 }),
        labelColor: '#475569'
    },
    dense: {
        fill: new ol.style.Fill({ color: 'rgba(11, 74, 125, 0.16)' }),
        stroke: new ol.style.Stroke({ color: 'rgba(11, 74, 125, 0.65)', lineDash: [4, 3], width: 1.15 }),
        labelColor: '#0B4A7D'
    }
};
var kecBaseCache = {};
var kecStyleCache = {};

function getKecTier(count) {
    if (count === 0) return 'nonbrt';
    return count <= 5 ? 'limited' : 'dense';
}

var style_BatasAdministrasiKecamatan_1 = function(feature, resolution) {
    var count = Number(feature.get('halte_count') || 0);
    var tierKey = getKecTier(count);
    var cfg = KEC_TIER_STYLES[tierKey];
    if (resolution > 45 || !feature.get('kecamatan')) {
        if (!kecBaseCache[tierKey]) {
            kecBaseCache[tierKey] = [new ol.style.Style({
                stroke: cfg.stroke,
                fill: cfg.fill
            })];
        }
        return kecBaseCache[tierKey];
    }
    var name = String(feature.get('kecamatan'));
    var cacheKey = tierKey + '|' + name;
    if (!kecStyleCache[cacheKey]) {
        kecStyleCache[cacheKey] = [new ol.style.Style({
            stroke: cfg.stroke,
            fill: cfg.fill,
            text: createTextStyle(
                feature, resolution, name,
                '600 10px "Plus Jakarta Sans", system-ui, sans-serif',
                cfg.labelColor, 'point', 'rgba(255, 255, 255, 0.92)', 3,
                'center', 0, 0, false, 0
            )
        })];
    }
    return kecStyleCache[cacheKey];
};
