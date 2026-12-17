var halteStyleCache = {};
var halteStroke = new ol.style.Stroke({ color: '#ffffff', width: 1.8 });
var halteFillRegular = new ol.style.Fill({ color: '#0F172A' });
var halteFillHub = new ol.style.Fill({ color: '#F59E0B' });

var style_HalteTransjakarta_3 = function(feature, resolution) {
    if (feature.get('hiddenByFilter')) {
        return [];
    }
    var koridor = String(feature.get('koridor') || '');
    var isTransitHub = koridor.indexOf(',') !== -1;
    var isClose = resolution <= 18;
    var labelText = (resolution <= 8 && feature.get('nama'))
        ? String(feature.get('nama')).replace(/^HALTE\s+/i, '')
        : '';
    var key = (isTransitHub ? '1' : '0') + '|' + (isClose ? '1' : '0') + '|' + labelText;
    if (!halteStyleCache[key]) {
        var radius = isClose ? (isTransitHub ? 6.5 : 5.2) : (isTransitHub ? 4.8 : 3.8);
        halteStyleCache[key] = [new ol.style.Style({
            image: new ol.style.Circle({
                radius: radius,
                fill: isTransitHub ? halteFillHub : halteFillRegular,
                stroke: halteStroke
            }),
            text: labelText ? createTextStyle(
                feature, resolution, labelText,
                '600 10.5px "Plus Jakarta Sans", system-ui, sans-serif',
                '#0F172A', 'point', '#ffffff', 3,
                'left', 9, 0, false, 0
            ) : undefined
        })];
    }
    return halteStyleCache[key];
};

var busStopStyleCache = {};
var busStopStroke = new ol.style.Stroke({ color: '#ffffff', width: 1.1 });
var busStopFill = new ol.style.Fill({ color: '#0284C7' });
var style_BusStopNonBRT_5 = function(feature, resolution) {
    if (feature.get('hiddenByFilter')) {
        return [];
    }
    var isClose = resolution <= 12;
    var labelText = (resolution <= 4 && feature.get('nama')) ? String(feature.get('nama')) : '';
    var key = (isClose ? '1' : '0') + '|' + labelText;
    if (!busStopStyleCache[key]) {
        busStopStyleCache[key] = [new ol.style.Style({
            image: new ol.style.Circle({
                radius: isClose ? 3.2 : 2.1,
                fill: busStopFill,
                stroke: busStopStroke
            }),
            text: labelText ? createTextStyle(
                feature, resolution, labelText,
                '500 9.5px "Plus Jakarta Sans", system-ui, sans-serif',
                '#0369A1', 'point', '#ffffff', 2.5,
                'left', 7, 0, false, 0
            ) : undefined
        })];
    }
    return busStopStyleCache[key];
};
