var TJ_CORRIDOR_COLORS = {
    '1': '#D02127',
    '2': '#294A99',
    '3': '#FBC71F',
    '4': '#502D5F',
    '5': '#CC6128',
    '6': '#2CA74A',
    '7': '#E82860',
    '8': '#D73492',
    '9': '#43A09A',
    '10': '#961F22',
    '11': '#2E3192',
    '12': '#77BB79'
};

var TJ_GTFS_FARE = 'Rp3.500 (Reguler BRT)';
var TJ_GTFS_HEADWAY = {
    '1': { min: 6, label: '6 menit' },
    '2': { min: 15, label: '3 - 15 menit' },
    '3': { min: 13, label: '5 - 13 menit' },
    '4': { min: 8, label: '8 - 20 menit' },
    '5': { min: 6, label: '5 - 6 menit' },
    '6': { min: 6, label: '3 - 6 menit' },
    '7': { min: 7, label: '7 menit' },
    '8': { min: 5, label: '4 - 6 menit' },
    '9': { min: 6, label: '4 - 7 menit' },
    '10': { min: 3, label: '3 menit' },
    '11': { min: 7, label: '5 - 8 menit' },
    '12': { min: 17, label: '15 - 28 menit' }
};

function getCorridorChipColors(corridor) {
    var c = String(corridor || '').trim();
    return {
        bg: TJ_CORRIDOR_COLORS[c] || '#0B4F8A',
        fg: (c === '3' || c === '12') ? '#0F172A' : '#FFFFFF'
    };
}

var busSimStyleCache = {};
var busSimStroke = new ol.style.Stroke({ color: '#ffffff', width: 2 });
var nonBrtSimStroke = new ol.style.Stroke({ color: '#ffffff', width: 1.7 });
var style_SimulasiArmada_4 = function(feature, resolution) {
    if (feature.get('hiddenByFilter')) {
        return [];
    }
    var serviceType = String(feature.get('service_type') || 'BRT');
    var corridor = String(feature.get('corridor') || '').trim();
    var isNonBrt = serviceType !== 'BRT';
    var showCode = !isNonBrt || resolution <= 26;
    var key = serviceType + '|' + (showCode ? corridor : '_dot');
    if (!busSimStyleCache[key]) {
        var bg = serviceType === 'Transjabodetabek'
            ? '#0F766E'
            : (serviceType === 'Non-BRT' ? '#0284C7' : getCorridorChipColors(corridor).bg);
        var fg = isNonBrt ? '#FFFFFF' : getCorridorChipColors(corridor).fg;
        var radius = !isNonBrt
            ? 8.5
            : (showCode ? (corridor.length >= 3 ? 10.5 : 8.5) : 5.5);
        var fontSpec = (!isNonBrt ? '700 9.5px' : (corridor.length >= 3 ? '700 7.5px' : '700 8px')) +
            ' "Plus Jakarta Sans", system-ui, sans-serif';
        busSimStyleCache[key] = [new ol.style.Style({
            image: new ol.style.Circle({
                radius: radius,
                fill: new ol.style.Fill({ color: bg }),
                stroke: isNonBrt ? nonBrtSimStroke : busSimStroke
            }),
            text: showCode ? new ol.style.Text({
                text: corridor,
                font: fontSpec,
                fill: new ol.style.Fill({ color: fg }),
                textBaseline: 'middle',
                textAlign: 'center'
            }) : undefined
        })];
    }
    return busSimStyleCache[key];
};

var jalurCasingStyle = new ol.style.Style({
    stroke: new ol.style.Stroke({
        color: 'rgba(255, 255, 255, 0.94)',
        lineCap: 'round',
        lineJoin: 'round',
        width: 5.2
    })
});
var jalurStyleCache = {};

var style_JalurTransjakarta_2 = function(feature, resolution) {
    if (feature.get('hiddenByFilter')) {
        return [];
    }
    var corridor = String(feature.get('corridor') || '').trim();
    var showLabel = resolution <= 14 && corridor !== '';
    var key = corridor + '|' + (showLabel ? '1' : '0');
    if (!jalurStyleCache[key]) {
        var lineColor = TJ_CORRIDOR_COLORS[corridor] || '#0B5ED7';
        var labelFill = corridor === '3' ? '#78350F' : lineColor;
        jalurStyleCache[key] = [
            jalurCasingStyle,
            new ol.style.Style({
                stroke: new ol.style.Stroke({
                    color: lineColor,
                    lineCap: 'round',
                    lineJoin: 'round',
                    width: 3.0
                }),
                text: showLabel ? createTextStyle(
                    feature, resolution, 'K' + corridor,
                    '700 10px "Plus Jakarta Sans", system-ui, sans-serif',
                    labelFill, 'line', '#ffffff', 3.5,
                    'center', 0, 0, false, 450
                ) : undefined
            })
        ];
    }
    return jalurStyleCache[key];
};

var nonBrtStyleCache = {};
var style_JalurNonBRT_4 = function(feature, resolution) {
    if (feature.get('hiddenByFilter')) {
        return [];
    }
    var tp = String(feature.get('tprute') || '');
    var isJabodetabek = tp.indexOf('Transjabodetabek') !== -1;
    var showLabel = resolution <= 5 && feature.get('kodrute');
    var labelText = showLabel ? String(feature.get('kodrute')) : '';
    var key = (isJabodetabek ? '1' : '0') + '|' + (resolution <= 18 ? '1' : '0') + '|' + labelText;
    if (!nonBrtStyleCache[key]) {
        var color = isJabodetabek ? 'rgba(15, 118, 110, 0.85)' : 'rgba(2, 132, 199, 0.72)';
        var width = isJabodetabek ? 2.0 : 1.5;
        nonBrtStyleCache[key] = [new ol.style.Style({
            stroke: new ol.style.Stroke({
                color: color,
                lineDash: [5, 4],
                lineCap: 'round',
                lineJoin: 'round',
                width: width
            }),
            text: labelText ? createTextStyle(
                feature, resolution, labelText,
                '700 9.5px "Plus Jakarta Sans", system-ui, sans-serif',
                isJabodetabek ? '#0F766E' : '#0369A1', 'line', '#ffffff', 3,
                'center', 0, 0, false, 400
            ) : undefined
        })];
    }
    return nonBrtStyleCache[key];
};
