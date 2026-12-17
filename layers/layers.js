var wms_layers = [];

var lyr_CartoPositron_0 = new ol.layer.Tile({
    'title': 'Peta Terang (Esri Light Gray)',
    'type': 'base',
    'opacity': 1.000000,
    source: new ol.source.XYZ({
        attributions: '&copy; Esri',
        url: 'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}'
    })
});

var lyr_OSM_0 = new ol.layer.Tile({
    'title': 'OpenStreetMap',
    'type': 'base',
    'opacity': 1.000000,
    source: new ol.source.OSM()
});

var lyr_EsriDarkGray_0 = new ol.layer.Tile({
    'title': 'Peta Gelap (Esri Dark Gray)',
    'type': 'base',
    'opacity': 1.000000,
    source: new ol.source.XYZ({
        attributions: '&copy; Esri',
        url: 'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
    })
});

var format_BatasAdministrasiKecamatan_1 = new ol.format.GeoJSON();
var features_BatasAdministrasiKecamatan_1 = format_BatasAdministrasiKecamatan_1.readFeatures(
    json_BatasAdministrasiKecamatan_1,
    {dataProjection: 'EPSG:4326', featureProjection: 'EPSG:3857'}
);
var format_HalteTransjakarta_3 = new ol.format.GeoJSON();
var features_HalteTransjakarta_3 = format_HalteTransjakarta_3.readFeatures(
    json_HalteTransjakarta_3,
    {dataProjection: 'EPSG:4326', featureProjection: 'EPSG:3857'}
);
var format_JalurNonBRT_4 = new ol.format.GeoJSON();
var features_JalurNonBRT_4 = format_JalurNonBRT_4.readFeatures(
    json_JalurNonBRT_4,
    {dataProjection: 'EPSG:4326', featureProjection: 'EPSG:3857'}
);
var format_BusStopNonBRT_5 = new ol.format.GeoJSON();
var features_BusStopNonBRT_5 = format_BusStopNonBRT_5.readFeatures(
    json_BusStopNonBRT_5,
    {dataProjection: 'EPSG:4326', featureProjection: 'EPSG:3857'}
);

function countCoordsInGeom(geom, ext, coordsList) {
    var count = 0;
    for (var i = 0; i < coordsList.length; i++) {
        var c = coordsList[i];
        if (ol.extent.containsCoordinate(ext, c) && geom.intersectsCoordinate(c)) {
            count++;
        }
    }
    return count;
}

// Overlay point-in-polygon: bandingkan halte BRT vs bus stop Non-BRT per kecamatan
var brtCoords = features_HalteTransjakarta_3.map(function(f) { return f.getGeometry().getCoordinates(); });
var nonBrtCoords = features_BusStopNonBRT_5.map(function(f) { return f.getGeometry().getCoordinates(); });
var TJ_NONBRT_KEC_COUNT = 0;
features_BatasAdministrasiKecamatan_1.forEach(function(kecFeat) {
    var geom = kecFeat.getGeometry();
    var ext = geom.getExtent();
    var brtCount = countCoordsInGeom(geom, ext, brtCoords);
    var nonBrtCount = countCoordsInGeom(geom, ext, nonBrtCoords);
    if (brtCount === 0) TJ_NONBRT_KEC_COUNT++;
    kecFeat.set('halte_count', brtCount);
    kecFeat.set('nonbrt_count', nonBrtCount);
    kecFeat.set('status_layanan', brtCount === 0
        ? 'Ditopang Non-BRT (0 Halte BRT)'
        : (brtCount <= 5 ? 'Campuran BRT Terbatas (1-5 Halte BRT)' : 'Pusat Infrastruktur BRT (>5 Halte BRT)'));
});

var jsonSource_BatasAdministrasiKecamatan_1 = new ol.source.Vector({
    attributions: 'Jakarta Satu / Pemprov DKI Jakarta'
});
jsonSource_BatasAdministrasiKecamatan_1.addFeatures(features_BatasAdministrasiKecamatan_1);
var kecLegendHtml = '<span class="legend-icon-slot"><span class="legend-swatch kec-swatch-nonbrt"></span></span>' +
    '<span class="corridor-legend-wrap"><span>Infrastruktur Kec. (BRT vs Non-BRT)</span>' +
    '<span class="kec-legend-row">' +
    '<span class="kec-legend-item"><span class="legend-swatch kec-swatch-nonbrt"></span>0 BRT</span>' +
    '<span class="kec-legend-item"><span class="legend-swatch kec-swatch-limited"></span>1-5 BRT</span>' +
    '<span class="kec-legend-item"><span class="legend-swatch kec-swatch-dense"></span>&gt;5 BRT</span>' +
    '</span></span>';
var lyr_BatasAdministrasiKecamatan_1 = new ol.layer.VectorImage({
    declutter: false,
    source: jsonSource_BatasAdministrasiKecamatan_1,
    style: style_BatasAdministrasiKecamatan_1,
    popuplayertitle: 'Infrastruktur Kecamatan (BRT vs Non-BRT)',
    interactive: true,
    title: kecLegendHtml
});

var format_JalurTransjakarta_2 = new ol.format.GeoJSON();
var features_JalurTransjakarta_2 = format_JalurTransjakarta_2.readFeatures(
    json_JalurTransjakarta_2,
    {dataProjection: 'EPSG:4326', featureProjection: 'EPSG:3857'}
);
var jsonSource_JalurTransjakarta_2 = new ol.source.Vector({
    attributions: 'PT Transportasi Jakarta / Jakarta Satu'
});
features_JalurTransjakarta_2.forEach(function(f) {
    var c = String(f.get('corridor') || '').trim();
    var hw = TJ_GTFS_HEADWAY[c];
    f.set('headway_gtfs', hw ? hw.label : '-');
    f.set('tarif_gtfs', TJ_GTFS_FARE);
});
jsonSource_JalurTransjakarta_2.addFeatures(features_JalurTransjakarta_2);
var corridorLegendHtml = '<span class="legend-icon-slot"><span class="legend-swatch legend-line"></span></span>' +
    '<span class="corridor-legend-wrap"><span>Jalur Koridor BRT (K1-K12)</span><span class="corridor-legend-grid">' +
    Object.keys(TJ_CORRIDOR_COLORS).map(function(k) {
        var c = getCorridorChipColors(k);
        return '<span class="corridor-chip" style="background:' + c.bg + ';color:' + c.fg + '">K' + k + '</span>';
    }).join('') +
    '</span></span>';

var lyr_JalurTransjakarta_2 = new ol.layer.VectorImage({
    declutter: false,
    source: jsonSource_JalurTransjakarta_2,
    style: style_JalurTransjakarta_2,
    popuplayertitle: 'Jalur Koridor Transjakarta',
    interactive: true,
    title: corridorLegendHtml
});

var jsonSource_JalurNonBRT_4 = new ol.source.Vector({
    attributions: 'Jakarta Satu REST (Jaklingko Rute_TJ)'
});
jsonSource_JalurNonBRT_4.addFeatures(features_JalurNonBRT_4);
var nonBrtLegendHtml = '<span class="legend-icon-slot"><span class="legend-swatch legend-line-nonbrt"></span></span>' +
    '<span class="corridor-legend-wrap"><span>Jalur Non-BRT &amp; Transjabodetabek</span>' +
    '<span class="kec-legend-row">' +
    '<span class="kec-legend-item"><span class="legend-line-nonbrt"></span>Non-BRT</span>' +
    '<span class="kec-legend-item"><span class="legend-line-jabodetabek"></span>Transjabodetabek</span>' +
    '</span></span>';

var lyr_JalurNonBRT_4 = new ol.layer.VectorImage({
    declutter: false,
    source: jsonSource_JalurNonBRT_4,
    style: style_JalurNonBRT_4,
    popuplayertitle: 'Jalur Non-BRT & Transjabodetabek',
    interactive: true,
    title: nonBrtLegendHtml
});

var jsonSource_BusStopNonBRT_5 = new ol.source.Vector({
    attributions: 'Jakarta Satu REST (Perhentian_TJ)'
});
jsonSource_BusStopNonBRT_5.addFeatures(features_BusStopNonBRT_5);
var lyr_BusStopNonBRT_5 = new ol.layer.VectorImage({
    declutter: false,
    source: jsonSource_BusStopNonBRT_5,
    style: style_BusStopNonBRT_5,
    popuplayertitle: 'Bus Stop Non-BRT & Transjabodetabek',
    interactive: true,
    title: '<span class="legend-icon-slot"><span class="legend-swatch legend-stop-nonbrt"></span></span><span>Bus Stop Non-BRT (2.945 titik)</span>'
});

var jsonSource_HalteTransjakarta_3 = new ol.source.Vector({
    attributions: 'PT Transportasi Jakarta / Jakarta Satu'
});
jsonSource_HalteTransjakarta_3.addFeatures(features_HalteTransjakarta_3);
var lyr_HalteTransjakarta_3 = new ol.layer.VectorImage({
    declutter: false,
    source: jsonSource_HalteTransjakarta_3,
    style: style_HalteTransjakarta_3,
    popuplayertitle: 'Halte Transjakarta (BRT)',
    interactive: true,
    title: '<span class="legend-icon-slot"><span class="legend-swatch legend-point"></span></span><span>Halte BRT (Reguler / Transit)</span>'
});

// Mini analisis spasial: buffer jangkauan jalan kaki 500 m dari Halte BRT
var BUFFER_RADIUS_3857 = 500 / Math.cos(-6.2 * Math.PI / 180);
var bufferStyleCached = [new ol.style.Style({
    fill: new ol.style.Fill({ color: 'rgba(13, 148, 136, 0.15)' }),
    stroke: new ol.style.Stroke({ color: 'rgba(15, 118, 110, 0.48)', width: 1 })
})];
var style_BufferJangkauan_5 = function(feature) {
    return feature.get('hiddenByFilter') ? [] : bufferStyleCached;
};
var jsonSource_BufferJangkauan_5 = new ol.source.Vector({
    attributions: 'Analisis Buffer 500 m Halte BRT'
});
jsonSource_BufferJangkauan_5.addFeatures(features_HalteTransjakarta_3.map(function(h) {
    return new ol.Feature({
        geometry: new ol.geom.Circle(h.getGeometry().getCoordinates(), BUFFER_RADIUS_3857),
        koridor: h.get('koridor')
    });
}));
var lyr_BufferJangkauan_5 = new ol.layer.VectorImage({
    declutter: false,
    source: jsonSource_BufferJangkauan_5,
    style: style_BufferJangkauan_5,
    popuplayertitle: 'Buffer Jangkauan Halte BRT (500 m)',
    interactive: false,
    title: '<span class="legend-icon-slot"><span class="legend-swatch legend-buffer"></span></span><span>Buffer Jalan Kaki BRT (500 m)</span>'
});

var jsonSource_SimulasiArmada_4 = new ol.source.Vector({
    attributions: 'GTFS Statis PT Transportasi Jakarta (CC BY 4.0)'
});
var lyr_SimulasiArmada_4 = new ol.layer.Vector({
    declutter: false,
    source: jsonSource_SimulasiArmada_4,
    style: style_SimulasiArmada_4,
    popuplayertitle: 'Simulasi Armada Transjakarta (GTFS)',
    interactive: true,
    title: '<span class="legend-icon-slot"><span class="legend-swatch legend-bus"></span></span><span>Simulasi Armada (BRT &amp; Non-BRT)</span>'
});

lyr_CartoPositron_0.setVisible(true);
lyr_OSM_0.setVisible(false);
lyr_EsriDarkGray_0.setVisible(false);
lyr_BatasAdministrasiKecamatan_1.setVisible(true);
lyr_BufferJangkauan_5.setVisible(false);
lyr_JalurNonBRT_4.setVisible(true);
lyr_JalurTransjakarta_2.setVisible(true);
lyr_BusStopNonBRT_5.setVisible(true);
lyr_HalteTransjakarta_3.setVisible(true);
lyr_SimulasiArmada_4.setVisible(true);

var layersList = [
    lyr_CartoPositron_0,
    lyr_OSM_0,
    lyr_EsriDarkGray_0,
    lyr_BatasAdministrasiKecamatan_1,
    lyr_BufferJangkauan_5,
    lyr_JalurNonBRT_4,
    lyr_JalurTransjakarta_2,
    lyr_BusStopNonBRT_5,
    lyr_HalteTransjakarta_3,
    lyr_SimulasiArmada_4
];

lyr_BatasAdministrasiKecamatan_1.set('fieldAliases', {
    'objectid': 'objectid',
    'no_kab': 'no_kab',
    'no_kec': 'no_kec',
    'kecamatan': 'Kecamatan',
    'wilayah': 'Kota Administrasi',
    'halte_count': 'Halte BRT (K1-12)',
    'nonbrt_count': 'Bus Stop Non-BRT',
    'status_layanan': 'Status Infrastruktur',
    'SHAPE__Len': 'SHAPE__Len',
    'SHAPE__Are': 'SHAPE__Are'
});
lyr_JalurNonBRT_4.set('fieldAliases', {
    'fid': 'fid',
    'kodrute': 'Kode Rute',
    'nmrute': 'Rute Layanan',
    'tprute': 'Kategori Layanan',
    'km': 'Panjang Rute (km)',
    'headway_min': 'headway_min',
    'headway_gtfs': 'Headway (GTFS)',
    'tarif_gtfs': 'Tarif Resmi',
    'tpbus': 'Kode Tipe Bus'
});
lyr_BusStopNonBRT_5.set('fieldAliases', {
    'idstop': 'Kode Perhentian',
    'nama': 'Nama Bus Stop',
    'jenis': 'Jenis Perhentian',
    'layanan': 'Kategori Layanan',
    'rute': 'Rute Melintas',
    'kecamatan': 'Kecamatan',
    'kota_admin': 'Kota / Kab.'
});
lyr_JalurTransjakarta_2.set('fieldAliases', {
    'fid': 'fid',
    'id': 'id',
    'route': 'Rute Layanan',
    'corridor': 'Koridor',
    'length': 'Panjang Jalur (km)',
    'headway_gtfs': 'Headway (GTFS)',
    'tarif_gtfs': 'Tarif Resmi',
    'SHAPE__Length': 'SHAPE__Length'
});
lyr_SimulasiArmada_4.set('fieldAliases', {
    'bus_code': 'Kode Armada',
    'service_type': 'Jenis Layanan',
    'corridor': 'Koridor / Rute',
    'route': 'Rute Layanan',
    'headway_gtfs': 'Headway (GTFS)',
    'tarif_gtfs': 'Tarif Resmi',
    'sim_speed': 'Ritme Simulasi',
    'status': 'Sumber Model'
});
lyr_HalteTransjakarta_3.set('fieldAliases', {
    'fid': 'fid',
    'nama': 'Nama Halte',
    'jenis': 'Jenis Fasilitas',
    'kelurahan': 'Kelurahan',
    'kecamatan': 'Kecamatan',
    'kota_admin': 'Kota Administrasi',
    'alamat': 'Jalan / Lokasi',
    'nama_pengi': 'nama_pengi',
    'tanggal_in': 'tanggal_in',
    'koridor': 'Koridor'
});

lyr_BatasAdministrasiKecamatan_1.set('fieldImages', {
    'objectid': 'Hidden',
    'no_kab': 'Hidden',
    'no_kec': 'Hidden',
    'kecamatan': 'TextEdit',
    'wilayah': 'TextEdit',
    'halte_count': 'TextEdit',
    'nonbrt_count': 'TextEdit',
    'status_layanan': 'TextEdit',
    'SHAPE__Len': 'Hidden',
    'SHAPE__Are': 'Hidden'
});
lyr_JalurNonBRT_4.set('fieldImages', {
    'fid': 'Hidden',
    'kodrute': 'TextEdit',
    'nmrute': 'TextEdit',
    'tprute': 'TextEdit',
    'km': 'TextEdit',
    'headway_min': 'Hidden',
    'headway_gtfs': 'TextEdit',
    'tarif_gtfs': 'TextEdit',
    'tpbus': 'Hidden'
});
lyr_BusStopNonBRT_5.set('fieldImages', {
    'idstop': 'Hidden',
    'nama': 'TextEdit',
    'jenis': 'TextEdit',
    'layanan': 'TextEdit',
    'rute': 'TextEdit',
    'kecamatan': 'TextEdit',
    'kota_admin': 'TextEdit'
});
lyr_JalurTransjakarta_2.set('fieldImages', {
    'fid': 'Hidden',
    'id': 'Hidden',
    'route': 'TextEdit',
    'corridor': 'TextEdit',
    'length': 'TextEdit',
    'headway_gtfs': 'TextEdit',
    'tarif_gtfs': 'TextEdit',
    'SHAPE__Length': 'Hidden'
});
lyr_SimulasiArmada_4.set('fieldImages', {
    'bus_code': 'TextEdit',
    'service_type': 'TextEdit',
    'corridor': 'TextEdit',
    'route': 'TextEdit',
    'headway_gtfs': 'TextEdit',
    'tarif_gtfs': 'TextEdit',
    'sim_speed': 'TextEdit',
    'status': 'TextEdit'
});
lyr_HalteTransjakarta_3.set('fieldImages', {
    'fid': 'Hidden',
    'nama': 'TextEdit',
    'jenis': 'TextEdit',
    'kelurahan': 'TextEdit',
    'kecamatan': 'TextEdit',
    'kota_admin': 'TextEdit',
    'alamat': 'TextEdit',
    'nama_pengi': 'Hidden',
    'tanggal_in': 'Hidden',
    'koridor': 'TextEdit'
});

lyr_BatasAdministrasiKecamatan_1.set('fieldLabels', {
    'objectid': 'hidden field',
    'no_kab': 'hidden field',
    'no_kec': 'hidden field',
    'kecamatan': 'inline label - visible with data',
    'wilayah': 'inline label - visible with data',
    'halte_count': 'inline label - visible with data',
    'nonbrt_count': 'inline label - visible with data',
    'status_layanan': 'inline label - visible with data',
    'SHAPE__Len': 'hidden field',
    'SHAPE__Are': 'hidden field'
});
lyr_JalurNonBRT_4.set('fieldLabels', {
    'fid': 'hidden field',
    'kodrute': 'inline label - visible with data',
    'nmrute': 'inline label - visible with data',
    'tprute': 'inline label - visible with data',
    'km': 'inline label - visible with data',
    'headway_min': 'hidden field',
    'headway_gtfs': 'inline label - visible with data',
    'tarif_gtfs': 'inline label - visible with data',
    'tpbus': 'hidden field'
});
lyr_BusStopNonBRT_5.set('fieldLabels', {
    'idstop': 'hidden field',
    'nama': 'inline label - visible with data',
    'jenis': 'inline label - visible with data',
    'layanan': 'inline label - visible with data',
    'rute': 'inline label - visible with data',
    'kecamatan': 'inline label - visible with data',
    'kota_admin': 'inline label - visible with data'
});
lyr_JalurTransjakarta_2.set('fieldLabels', {
    'fid': 'hidden field',
    'id': 'hidden field',
    'corridor': 'inline label - visible with data',
    'route': 'inline label - visible with data',
    'length': 'inline label - visible with data',
    'headway_gtfs': 'inline label - visible with data',
    'tarif_gtfs': 'inline label - visible with data',
    'SHAPE__Length': 'hidden field'
});
lyr_SimulasiArmada_4.set('fieldLabels', {
    'bus_code': 'inline label - visible with data',
    'service_type': 'inline label - visible with data',
    'corridor': 'inline label - visible with data',
    'route': 'inline label - visible with data',
    'headway_gtfs': 'inline label - visible with data',
    'tarif_gtfs': 'inline label - visible with data',
    'sim_speed': 'inline label - visible with data',
    'status': 'inline label - visible with data'
});
lyr_HalteTransjakarta_3.set('fieldLabels', {
    'fid': 'hidden field',
    'nama': 'inline label - visible with data',
    'koridor': 'inline label - visible with data',
    'alamat': 'inline label - visible with data',
    'kelurahan': 'inline label - visible with data',
    'kecamatan': 'inline label - visible with data',
    'kota_admin': 'inline label - visible with data',
    'jenis': 'inline label - visible with data',
    'nama_pengi': 'hidden field',
    'tanggal_in': 'hidden field'
});

lyr_HalteTransjakarta_3.on('precompose', function(evt) {
    evt.context.globalCompositeOperation = 'normal';
});
