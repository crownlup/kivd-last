
var map = new ol.Map({
    target: 'map',
    renderer: 'canvas',
    pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
    interactions: ol.interaction.defaults.defaults({ zoomDuration: 90 }),
    layers: layersList,
    view: new ol.View({
        constrainResolution: false,
        maxZoom: 28,
        minZoom: 1,
        
    })
});

//initial view - epsg:3857 coordinates if not "Match project CRS"
map.getView().fit([11874877.108158, -704936.872132, 11913976.579900, -679858.673338], map.getSize());

function styleCursorMove() {
    map.on('pointerdrag', function() {
        map.getViewport().style.cursor = "move";
    });
    map.on('pointerup', function() {
        map.getViewport().style.cursor = "default";
    });
}
styleCursorMove();

////small screen definition
    var hasTouchScreen = map.getViewport().classList.contains('ol-touch');
    var isSmallScreen = window.innerWidth < 650;

////controls container

    //top left container
    var topLeftContainer = new ol.control.Control({
        element: (() => {
            var topLeftContainer = document.createElement('div');
            topLeftContainer.id = 'top-left-container';
            return topLeftContainer;
        })(),
    });
    map.addControl(topLeftContainer)

    //bottom left container
    var bottomLeftContainer = new ol.control.Control({
        element: (() => {
            var bottomLeftContainer = document.createElement('div');
            bottomLeftContainer.id = 'bottom-left-container';
            return bottomLeftContainer;
        })(),
    });
    map.addControl(bottomLeftContainer)
  
    //top right container
    var topRightContainer = new ol.control.Control({
        element: (() => {
            var topRightContainer = document.createElement('div');
            topRightContainer.id = 'top-right-container';
            return topRightContainer;
        })(),
    });
    map.addControl(topRightContainer)

    //bottom right container
    var bottomRightContainer = new ol.control.Control({
        element: (() => {
            var bottomRightContainer = document.createElement('div');
            bottomRightContainer.id = 'bottom-right-container';
            return bottomRightContainer;
        })(),
    });
    map.addControl(bottomRightContainer)

//popup
var container = document.getElementById('popup');
var content = document.getElementById('popup-content');
var closer = document.getElementById('popup-closer');
var sketch;

function stopMediaInPopup() {
    var mediaElements = container.querySelectorAll('audio, video');
    mediaElements.forEach(function(media) {
        media.pause();
        media.currentTime = 0;
    });
}
closer.onclick = function() {
    container.style.display = 'none';
    closer.blur();
    stopMediaInPopup();
    return false;
};
var overlayPopup = new ol.Overlay({
    element: container,
    positioning: 'bottom-center',
    offset: [0, -14],
    autoPan: {
        animation: { duration: 200 },
        margin: 72
    }
});
map.addOverlay(overlayPopup)
    
    
var NO_POPUP = 0
var ALL_FIELDS = 1

/**
 * Returns either NO_POPUP, ALL_FIELDS or the name of a single field to use for
 * a given layer
 * @param layerList {Array} List of ol.Layer instances
 * @param layer {ol.Layer} Layer to find field info about
 */
function getPopupFields(layerList, layer) {
    // Determine the index that the layer will have in the popupLayers Array,
    // if the layersList contains more items than popupLayers then we need to
    // adjust the index to take into account the base maps group
    var idx = layersList.indexOf(layer) - (layersList.length - popupLayers.length);
    return popupLayers[idx];
}

//highligth collection
var collection = new ol.Collection();
var featureOverlay = new ol.layer.Vector({
    map: map,
    source: new ol.source.Vector({
        features: collection,
        useSpatialIndex: false // optional, might improve performance
    }),
    style: [new ol.style.Style({
        stroke: new ol.style.Stroke({
            color: '#f00',
            width: 1
        }),
        fill: new ol.style.Fill({
            color: 'rgba(255,0,0,0.1)'
        }),
    })],
    updateWhileAnimating: false,
    updateWhileInteracting: false
});

var doHighlight = true;
var doHover = false;

function createPopupField(currentFeature, currentFeatureKeys, layer) {
    var popupText = '';
    for (var i = 0; i < currentFeatureKeys.length; i++) {
        if (currentFeatureKeys[i] != 'geometry' &&
            currentFeatureKeys[i] != 'layerObject' &&
            currentFeatureKeys[i] != 'idO' &&
            currentFeatureKeys[i] != '_mvtLayer_' &&
            currentFeatureKeys[i] != 'hiddenByFilter') {
            var popupField = '';
            if (layer.get('fieldLabels')[currentFeatureKeys[i]] == "hidden field") {
                continue;
            } else if (layer.get('fieldLabels')[currentFeatureKeys[i]] == "inline label - visible with data") {
                if (currentFeature.get(currentFeatureKeys[i]) == null) {
                    continue;
                }
            }
            if (layer.get('fieldLabels')[currentFeatureKeys[i]] == "inline label - always visible" ||
                layer.get('fieldLabels')[currentFeatureKeys[i]] == "inline label - visible with data") {
                popupField += '<th>' + layer.get('fieldAliases')[currentFeatureKeys[i]] + '</th><td>';
            } else {
                popupField += '<td colspan="2">';
            }
            if (layer.get('fieldLabels')[currentFeatureKeys[i]] == "header label - visible with data") {
                if (currentFeature.get(currentFeatureKeys[i]) == null) {
                    continue;
                }
            }
            if (layer.get('fieldLabels')[currentFeatureKeys[i]] == "header label - always visible" ||
                layer.get('fieldLabels')[currentFeatureKeys[i]] == "header label - visible with data") {
                popupField += '<strong>' + layer.get('fieldAliases')[currentFeatureKeys[i]] + '</strong><br />';
            }
            if (layer.get('fieldImages')[currentFeatureKeys[i]] != "ExternalResource") {
				var keyName = currentFeatureKeys[i];
				var rawVal = currentFeature.get(keyName);
				if (rawVal != null) {
					if ((keyName === 'koridor' || keyName === 'corridor') && typeof getCorridorChipColors === 'function') {
						var badges = String(rawVal).split(',').map(function(k) {
							var trimmed = k.trim();
							if (typeof TJ_CORRIDOR_COLORS !== 'undefined' && TJ_CORRIDOR_COLORS[trimmed]) {
								var c = getCorridorChipColors(trimmed);
								return '<span class="corridor-chip popup-chip" style="background:' + c.bg + ';color:' + c.fg + '">K' + trimmed + '</span>';
							}
							return '<span class="corridor-chip popup-chip nonbrt-chip">' + trimmed + '</span>';
						}).join('');
						popupField += '<div class="popup-badges">' + badges + '</div></td>';
					} else if (keyName === 'kodrute' || keyName === 'rute') {
						var routeBadges = String(rawVal).split(',').map(function(code) {
							return '<span class="corridor-chip popup-chip nonbrt-chip">' + code.trim() + '</span>';
						}).join('');
						popupField += '<div class="popup-badges">' + routeBadges + '</div></td>';
					} else if (keyName === 'status_layanan') {
						var statusText = String(rawVal);
						var tierCls = statusText.indexOf('Ditopang') !== -1 ? 'nonbrt' : (statusText.indexOf('Terbatas') !== -1 ? 'limited' : 'dense');
						popupField += '<span class="status-badge status-badge-' + tierCls + '">' + autolinker.link(statusText) + '</span></td>';
					} else if (keyName === 'halte_count') {
						popupField += '<strong class="popup-primary-val">' + rawVal + ' halte</strong></td>';
					} else if (keyName === 'nonbrt_count') {
						popupField += '<strong class="popup-primary-val">' + rawVal + ' titik</strong></td>';
					} else {
						var formattedVal = typeof rawVal === 'number' && !Number.isInteger(rawVal) ? rawVal.toFixed(2) : rawVal.toLocaleString();
						var linked = autolinker.link(formattedVal);
						if (keyName === 'nama' || keyName === 'route' || keyName === 'nmrute' || keyName === 'kecamatan' || keyName === 'bus_code') {
							popupField += '<strong class="popup-primary-val">' + linked + '</strong></td>';
						} else {
							popupField += linked + '</td>';
						}
					}
				}
			} else {
				var fieldValue = currentFeature.get(currentFeatureKeys[i]);
				if (/\.(gif|jpg|jpeg|tif|tiff|png|avif|webp|svg)$/i.test(fieldValue)) {
					popupField += (fieldValue != null ? '<img src="images/' + fieldValue.replace(/[\\\/:]/g, '_').trim() + '" /></td>' : '');
				} else if (/\.(mp4|webm|ogg|avi|mov|flv)$/i.test(fieldValue)) {
					popupField += (fieldValue != null ? '<video controls><source src="images/' + fieldValue.replace(/[\\\/:]/g, '_').trim() + '" type="video/mp4">Il tuo browser non supporta il tag video.</video></td>' : '');
				} else if (/\.(mp3|wav|ogg|aac|flac)$/i.test(fieldValue)) {
                    popupField += (fieldValue != null ? '<audio controls><source src="images/' + fieldValue.replace(/[\\\/:]/g, '_').trim() + '" type="audio/mpeg">Il tuo browser non supporta il tag audio.</audio></td>' : '');
                } else {
					popupField += (fieldValue != null ? autolinker.link(fieldValue.toLocaleString()) + '</td>' : '');
				}
			}
            popupText += '<tr>' + popupField + '</tr>';
        }
    }
    return popupText;
}

var highlight;
var autolinker = new Autolinker({truncate: {length: 30, location: 'smart'}});

var hoverRaf = 0;
function onPointerMove(evt) {
    if (evt.dragging || (!doHover && !doHighlight) || hoverRaf) {
        return;
    }
    hoverRaf = requestAnimationFrame(function() {
        hoverRaf = 0;
        var pixel = evt.pixel;
        var coord = evt.coordinate;
        var currentFeature;
        var currentLayer;
        var currentFeatureKeys;
        var clusteredFeatures;
        var clusterLength;
        var popupText = doHover ? '<ul>' : '';

        var featuresAndLayers = [];
        map.forEachFeatureAtPixel(pixel, function(feature, layer) {
            if (layer && feature instanceof ol.Feature && !feature.get('hiddenByFilter') && (layer.get("interactive") || layer.get("interactive") === undefined)) {
                if (!doHover && layer === lyr_BatasAdministrasiKecamatan_1) {
                    return;
                }
                featuresAndLayers.push({ feature, layer });
                if (!doHover) {
                    return true;
                }
            }
        }, { hitTolerance: 3 });

        map.getViewport().style.cursor = featuresAndLayers.length > 0 ? "pointer" : "";

        if (doHover) {
            for (var i = featuresAndLayers.length - 1; i >= 0; i--) {
                var feature = featuresAndLayers[i].feature;
                var layer = featuresAndLayers[i].layer;
                var doPopup = false;
                for (var k in layer.get('fieldImages')) {
                    if (layer.get('fieldImages')[k] != "Hidden") {
                        doPopup = true;
                    }
                }
                currentFeature = feature;
                currentLayer = layer;
                clusteredFeatures = feature.get("features");
                if (clusteredFeatures) {
                    clusterLength = clusteredFeatures.length;
                }
                if (typeof clusteredFeatures !== "undefined") {
                    if (doPopup) {
                        for (var n = 0; n < clusteredFeatures.length; n++) {
                            currentFeature = clusteredFeatures[n];
                            currentFeatureKeys = currentFeature.getKeys();
                            popupText += '<li><table>'
                            popupText += '<a>' + '<b>' + layer.get('popuplayertitle') + '</b>' + '</a>';
                            popupText += createPopupField(currentFeature, currentFeatureKeys, layer);
                            popupText += '</table></li>';
                        }
                    }
                } else {
                    currentFeatureKeys = currentFeature.getKeys();
                    if (doPopup) {
                        popupText += '<li><table>';
                        popupText += '<a>' + '<b>' + layer.get('popuplayertitle') + '</b>' + '</a>';
                        popupText += createPopupField(currentFeature, currentFeatureKeys, layer);
                        popupText += '</table></li>';
                    }
                }
            }
            if (popupText == '<ul>') {
                popupText = '';
            } else {
                popupText += '</ul>';
            }
        } else if (featuresAndLayers.length > 0) {
            currentFeature = featuresAndLayers[0].feature;
            currentLayer = featuresAndLayers[0].layer;
            clusteredFeatures = currentFeature.get("features");
            if (clusteredFeatures) {
                clusterLength = clusteredFeatures.length;
            }
        }
    
	if (doHighlight) {
        if (currentFeature !== highlight) {
            if (highlight) {
                featureOverlay.getSource().removeFeature(highlight);
            }
            if (currentFeature) {
                var featureStyle;
                if (typeof clusteredFeatures == "undefined") {
					var style = currentLayer.getStyle();
					var styleFunction = typeof style === 'function' ? style : function() { return style; };
					var stylesArr = styleFunction(currentFeature, map.getView().getResolution());
					featureStyle = stylesArr && stylesArr[0];
				} else {
					featureStyle = currentLayer.getStyle().toString();
				}

                if (currentFeature.getGeometry().getType() == 'Point' || currentFeature.getGeometry().getType() == 'MultiPoint') {
                    var radius = 7;
					if (typeof clusteredFeatures == "undefined") {
						if (featureStyle && featureStyle.getImage && featureStyle.getImage() && typeof featureStyle.getImage().getRadius === 'function') {
							radius = featureStyle.getImage().getRadius() + 2;
						}
					} else {
						radius = parseFloat(featureStyle.split('radius')[1].split(' ')[1]) + clusterLength;
					}

                    highlightStyle = new ol.style.Style({
                        image: new ol.style.Circle({
                            fill: new ol.style.Fill({
                                color: "rgba(245, 158, 11, 0.95)"
                            }),
                            stroke: new ol.style.Stroke({
                                color: "#ffffff",
                                width: 2
                            }),
                            radius: radius
                        })
                    });
                } else if (currentFeature.getGeometry().getType() == 'LineString' || currentFeature.getGeometry().getType() == 'MultiLineString') {
                    var featureWidth = (featureStyle && featureStyle.getStroke && featureStyle.getStroke()) ? featureStyle.getStroke().getWidth() + 1 : 4;

                    highlightStyle = new ol.style.Style({
                        stroke: new ol.style.Stroke({
                            color: 'rgba(245, 158, 11, 0.95)',
                            lineDash: null,
                            width: featureWidth
                        })
                    });

                } else {
                    highlightStyle = new ol.style.Style({
                        stroke: new ol.style.Stroke({
                            color: '#0B4F8A',
                            width: 2
                        }),
                        fill: new ol.style.Fill({
                            color: 'rgba(11, 79, 138, 0.14)'
                        })
                    });
                }
                featureOverlay.getSource().addFeature(currentFeature);
                featureOverlay.setStyle(highlightStyle);
            }
            highlight = currentFeature;
        }
    }

    if (doHover) {
        if (popupText) {
			content.innerHTML = popupText;
            container.style.display = 'block';
            overlayPopup.setPosition(coord);
        } else {
            container.style.display = 'none';
            closer.blur();
        }
    }
    });
};

map.on('pointermove', onPointerMove);

var popupContent = '';
var popupCoord = null;
var featuresPopupActive = false;

function updatePopup() {
    if (popupContent) {
        content.innerHTML = popupContent;
        container.style.display = 'block';
		overlayPopup.setPosition(popupCoord);
    } else {
        container.style.display = 'none';
        closer.blur();
        stopMediaInPopup();
    }
} 

function onSingleClickFeatures(evt) {
    if (doHover || sketch || measuring) {
        return;
    }
    if (!featuresPopupActive) {
        featuresPopupActive = true;
    }
    var pixel = map.getEventPixel(evt.originalEvent);
    var coord = evt.coordinate;
    var currentFeature;
    var currentFeatureKeys;
    var clusteredFeatures;
    var popupText = '<ul>';
    
    var hits = [];
    map.forEachFeatureAtPixel(pixel, function(feature, layer) {
        if (layer && feature instanceof ol.Feature && !feature.get('hiddenByFilter') && (layer.get("interactive") || layer.get("interactive") === undefined)) {
            hits.push({ feature: feature, layer: layer });
        }
    }, { hitTolerance: 4 });

    var layerPriority = function(lyr) {
        if (lyr === lyr_SimulasiArmada_4) return 0;
        if (lyr === lyr_HalteTransjakarta_3) return 1;
        if (lyr === lyr_JalurTransjakarta_2) return 2;
        return 3;
    };
    hits.sort(function(a, b) {
        return layerPriority(a.layer) - layerPriority(b.layer);
    });

    for (var h = 0; h < hits.length; h++) {
        var feature = hits[h].feature;
        var layer = hits[h].layer;
        var doPopup = false;
        for (var k in layer.get('fieldImages')) {
            if (layer.get('fieldImages')[k] !== "Hidden") {
                doPopup = true;
            }
        }
        currentFeature = feature;
        clusteredFeatures = feature.get("features");
        if (typeof clusteredFeatures !== "undefined") {
            if (doPopup) {
                for(var n = 0; n < clusteredFeatures.length; n++) {
                    currentFeature = clusteredFeatures[n];
                    currentFeatureKeys = currentFeature.getKeys();
                    popupText += '<li><table>';
                    popupText += '<a><b>' + layer.get('popuplayertitle') + '</b></a>';
                    popupText += createPopupField(currentFeature, currentFeatureKeys, layer);
                    popupText += '</table></li>';
                }
            }
        } else {
            currentFeatureKeys = currentFeature.getKeys();
            if (doPopup) {
                popupText += '<li><table>';
                popupText += '<a><b>' + layer.get('popuplayertitle') + '</b></a>';
                popupText += createPopupField(currentFeature, currentFeatureKeys, layer);
                popupText += '</table></li>';
            }
        }
    }
    if (popupText === '<ul>') {
        popupText = '';
    } else {
        popupText += '</ul>';
    }
	
	popupContent = popupText;
    popupCoord = coord;
    updatePopup();
}

map.on('singleclick', onSingleClickFeatures);

//get container
var topLeftContainerDiv = document.getElementById('top-left-container')
var bottomLeftContainerDiv = document.getElementById('bottom-left-container')
var topRightContainerDiv = document.getElementById('top-right-container')
var bottomRightContainerDiv = document.getElementById('bottom-right-container')

//title

//abstract


//geolocate
var geolocateLayer = new ol.layer.Vector({
    source: new ol.source.Vector(),
    displayInLayerSwitcher: false,
    style: new ol.style.Style({
        image: new ol.style.Circle({
            radius: 7,
            fill: new ol.style.Fill({ color: '#0284C7' }),
            stroke: new ol.style.Stroke({ color: '#ffffff', width: 2.5 })
        })
    })
});
map.addLayer(geolocateLayer);

var geolocateButton = document.createElement('button');
geolocateButton.className = 'geolocate-button';
geolocateButton.title = 'Lokasi Saya';
geolocateButton.setAttribute('aria-label', 'Pusatkan ke lokasi saya');
var geolocateControl = document.createElement('div');
geolocateControl.className = 'ol-unselectable ol-control geolocate';
geolocateControl.appendChild(geolocateButton);

function notifyGeolocateStatus(message) {
    geolocateButton.title = message;
    setTimeout(function() {
        geolocateButton.title = 'Lokasi Saya';
    }, 3500);
}

geolocateButton.addEventListener('click', function() {
    if (!navigator.geolocation) {
        notifyGeolocateStatus('Browser tidak mendukung geolokasi');
        return;
    }
    geolocateButton.disabled = true;
    navigator.geolocation.getCurrentPosition(
        function(pos) {
            geolocateButton.disabled = false;
            var coord = ol.proj.fromLonLat([pos.coords.longitude, pos.coords.latitude]);
            geolocateLayer.getSource().clear();
            geolocateLayer.getSource().addFeature(new ol.Feature(new ol.geom.Point(coord)));
            map.getView().animate({ center: coord, zoom: 15, duration: 500 });
        },
        function() {
            geolocateButton.disabled = false;
            notifyGeolocateStatus('Izin lokasi tidak tersedia atau ditolak');
        },
        { enableHighAccuracy: true, timeout: 8000 }
    );
});



//measurement
let measuring = false;

	const measureButton = document.createElement('button');
	measureButton.className = 'measure-button';
	measureButton.title = 'Ukur Jarak & Luas';
	measureButton.setAttribute('aria-label', 'Ukur Jarak & Luas');

	const measureControl = document.createElement('div');
	measureControl.className = 'ol-unselectable ol-control measure-control';
	measureControl.appendChild(measureButton);
	map.getTargetElement().appendChild(measureControl);

	// Event handler
	function handleMeasure() {
	  if (!measuring) {
		selectLabel.style.display = "";
		measureControl.classList.add('is-measuring');
		map.addInteraction(draw);
		createHelpTooltip();
		createMeasureTooltip();
		measuring = true;
	  } else {
		selectLabel.style.display = "none";
		measureControl.classList.remove('is-measuring');
		map.removeInteraction(draw);
		map.removeOverlay(helpTooltip);
		map.removeOverlay(measureTooltip);
		const staticTooltips = document.getElementsByClassName("tooltip-static");
		while (staticTooltips.length > 0) {
		  staticTooltips[0].parentNode.removeChild(staticTooltips[0]);
		}
		measureLayer.getSource().clear();
		sketch = null;
		measuring = false;
	  }
	}

	measureButton.addEventListener('click', handleMeasure);
	measureButton.addEventListener('touchstart', handleMeasure);

    map.on('pointermove', function(evt) {
        if (evt.dragging) {
            return;
        }
        if (measuring) {
            /** @type {string} */
            var helpMsg = 'Klik pada peta untuk mulai mengukur';
            if (sketch) {
                var geom = (sketch.getGeometry());
                if (geom instanceof ol.geom.Polygon) {
                    helpMsg = continuePolygonMsg;
                } else if (geom instanceof ol.geom.LineString) {
                    helpMsg = continueLineMsg;
                }
            }
            helpTooltipElement.innerHTML = helpMsg;
            helpTooltip.setPosition(evt.coordinate);
        }
    });
    

    var selectLabel = document.createElement("label");
    selectLabel.innerHTML = "&nbsp;Ukur:&nbsp;";

    var typeSelect = document.createElement("select");
    typeSelect.id = "type";

    var measurementOption = [
        { value: "LineString", description: "Jarak" },
        { value: "Polygon", description: "Luas" }
        ];
    measurementOption.forEach(function (option) {
        var optionElement = document.createElement("option");
        optionElement.value = option.value;
        optionElement.text = option.description;
        typeSelect.appendChild(optionElement);
    });

    selectLabel.appendChild(typeSelect);
    measureControl.appendChild(selectLabel);

    selectLabel.style.display = "none";
	/**
	 * Currently drawn feature.
	 * @type {ol.Feature}
	 */

	/**
	 * The help tooltip element.
	 * @type {Element}
	 */
	var helpTooltipElement;


	/**
	 * Overlay to show the help messages.
	 * @type {ol.Overlay}
	 */
	var helpTooltip;


	/**
	 * The measure tooltip element.
	 * @type {Element}
	 */
	var measureTooltipElement;


	/**
	 * Overlay to show the measurement.
	 * @type {ol.Overlay}
	 */
	var measureTooltip;


	/**
	 * Message to show when the user is drawing a line.
	 * @type {string}
	 */
	var continueLineMsg = 'Klik untuk lanjut, klik ganda selesai';
	var continuePolygonMsg = 'Klik untuk lanjut, klik ganda tutup area';


	var typeSelect = document.getElementById("type");
	var typeSelectForm = document.getElementById("form_measure");

	typeSelect.onchange = function (e) {		  
	  map.removeInteraction(draw);
	  addInteraction();
	  map.addInteraction(draw);		  
	};

	var measureLineStyle = new ol.style.Style({
	  stroke: new ol.style.Stroke({ 
		color: "rgba(0, 0, 255)", //blu
		lineDash: [10, 10],
		width: 4
	  }),
	  image: new ol.style.Circle({
		radius: 6,
		stroke: new ol.style.Stroke({
		  color: "rgba(255, 255, 255)", 
		  width: 1
		}),
	  })
	});

	var measureLineStyle2 = new ol.style.Style({	  
		stroke: new ol.style.Stroke({
			color: "rgba(255, 255, 255)", 
			lineDash: [10, 10],
			width: 2
		  }),
	  image: new ol.style.Circle({
		radius: 5,
		stroke: new ol.style.Stroke({
		  color: "rgba(0, 0, 255)", 
		  width: 1
		}),
			  fill: new ol.style.Fill({
		  color: "rgba(255, 204, 51, 0.4)", 
		}),
		  })
	});

	var labelStyle = new ol.style.Style({
	  text: new ol.style.Text({
		font: "14px Calibri,sans-serif",
		fill: new ol.style.Fill({
		  color: "rgba(0, 0, 0, 1)"
		}),
		stroke: new ol.style.Stroke({
		  color: "rgba(255, 255, 255, 1)",
		  width: 3
		})
	  })
	});

	var labelStyleCache = [];

	var styleFunction = function (feature, type) {
	  var styles = [measureLineStyle, measureLineStyle2];
	  var geometry = feature.getGeometry();
	  var type = geometry.getType();
	  var lineString;
	  if (!type || type === type) {
		if (type === "Polygon") {
		  lineString = new ol.geom.LineString(geometry.getCoordinates()[0]);
		} else if (type === "LineString") {
		  lineString = geometry;
		}
	  }
	  if (lineString) {
		var count = 0;
		lineString.forEachSegment(function (a, b) {
		  var segment = new ol.geom.LineString([a, b]);
		  var label = formatLength(segment);
		  if (labelStyleCache.length - 1 < count) {
			labelStyleCache.push(labelStyle.clone());
		  }
		  labelStyleCache[count].setGeometry(segment);
		  labelStyleCache[count].getText().setText(label);
		  styles.push(labelStyleCache[count]);
		  count++;
		});
	  }
	  return styles;
	};
	var source = new ol.source.Vector();

	var measureLayer = new ol.layer.Vector({
	  source: source,
	  displayInLayerSwitcher: false,
	  style: function (feature) {
		labelStyleCache = [];
		return styleFunction(feature);
	  }
	});

	map.addLayer(measureLayer);

	var draw; // global so we can remove it later
	function addInteraction() {
	  var type = typeSelect.value;
	  draw = new ol.interaction.Draw({
		source: source,
		type: /** @type {ol.geom.GeometryType} */ (type),
		style: function (feature) {
				  return styleFunction(feature, type);
				}
	  });

	  var listener;
	  draw.on('drawstart',
		  function(evt) {
			// set sketch
			sketch = evt.feature;

			/** @type {ol.Coordinate|undefined} */
			var tooltipCoord = evt.coordinate;

			listener = sketch.getGeometry().on('change', function(evt) {
			  var geom = evt.target;
			  var output;
			  if (geom instanceof ol.geom.Polygon) {
					  output = formatArea(/** @type {ol.geom.Polygon} */ (geom));
					  tooltipCoord = geom.getInteriorPoint().getCoordinates();
					} else if (geom instanceof ol.geom.LineString) {
					  output = formatLength(/** @type {ol.geom.LineString} */ (geom));
					  tooltipCoord = geom.getLastCoordinate();
					}
			  measureTooltipElement.innerHTML = output;
			  measureTooltip.setPosition(tooltipCoord);
			});
		  }, this);

	  draw.on('drawend',
		  function(evt) {
			measureTooltipElement.className = 'tooltip tooltip-static';
			measureTooltip.setOffset([0, -7]);
			// unset sketch
			sketch = null;
			// unset tooltip so that a new one can be created
			measureTooltipElement = null;
			createMeasureTooltip();
			ol.Observable.unByKey(listener);
		  }, this);
	}


	/**
	 * Creates a new help tooltip
	 */
	function createHelpTooltip() {
	  if (helpTooltipElement) {
		helpTooltipElement.parentNode.removeChild(helpTooltipElement);
	  }
	  helpTooltipElement = document.createElement('div');
	  helpTooltipElement.className = 'tooltip hidden';
	  helpTooltip = new ol.Overlay({
		element: helpTooltipElement,
		offset: [15, 0],
		positioning: 'center-left'
	  });
	  map.addOverlay(helpTooltip);
	}


	/**
	 * Creates a new measure tooltip
	 */
	function createMeasureTooltip() {
	  if (measureTooltipElement) {
		measureTooltipElement.parentNode.removeChild(measureTooltipElement);
	  }
	  measureTooltipElement = document.createElement('div');
	  measureTooltipElement.className = 'tooltip tooltip-measure';
	  measureTooltip = new ol.Overlay({
		element: measureTooltipElement,
		offset: [0, -15],
		positioning: 'bottom-center'
	  });
	  map.addOverlay(measureTooltip);
	}


  /**
  * format length output
  * @param {ol.geom.LineString} line
  * @return {string}
  */
  var formatLength = function(line) {
    var length;
    var coordinates = line.getCoordinates();
    length = 0;
    var sourceProj = map.getView().getProjection();
    for (var i = 0, ii = coordinates.length - 1; i < ii; ++i) {
        var c1 = ol.proj.transform(coordinates[i], sourceProj, 'EPSG:4326');
        var c2 = ol.proj.transform(coordinates[i + 1], sourceProj, 'EPSG:4326');
        length += ol.sphere.getDistance(c1, c2);
      }
    var output;
    if (length > 100) {
      output = (Math.round(length / 1000 * 100) / 100) +
          ' ' + 'km';
    } else {
      output = (Math.round(length * 100) / 100) +
          ' ' + 'm';
    }
    return output;
  };

  /**
  * Format area output.
  * @param {ol.geom.Polygon} polygon The polygon.
  * @return {string} Formatted area.
  */
	var formatArea = function (polygon) {
		var sourceProj = map.getView().getProjection();
		var geom = polygon.clone().transform(sourceProj, 'EPSG:3857');
		var area = Math.abs(ol.sphere.getArea(geom));
		var output;
		if (area > 1000000) {
			output = Math.round((area / 1000000) * 1000) / 1000 + ' ' + 'km<sup>2</sup>';
		} else {
			output = Math.round(area * 100) / 100 + ' ' + 'm<sup>2</sup>';
		}
		return output.replace('.', ',');
	};

  addInteraction();

  var parentElement = document.querySelector(".measure-control");
  var elementToMove = document.getElementById("form_measure");
  if (elementToMove && parentElement) {
    parentElement.insertBefore(elementToMove, parentElement.firstChild);
  }


//geocoder


//layer search
var searchLayer = new SearchLayer({
    layer: lyr_HalteTransjakarta_3,
    extraLayers: [
        { layer: lyr_JalurNonBRT_4, kind: 'route' },
        { layer: lyr_BusStopNonBRT_5, kind: 'nonbrt-stop' }
    ],
    colName: 'nama',
    zoom: 16,
    collapsed: window.innerWidth < 680,
    maxResults: 10,
    placeholder: 'Cari halte / bus stop / rute (D21, 4B)...',
    map: map,
    beforeZoom: function(feat) {
        overlayPopup.setPosition(undefined);
        container.style.display = 'none';
        if (feat.get('hiddenByFilter') && typeof window.resetCorridorFilter === 'function') {
            window.resetCorridorFilter(true);
        }
    },
    onSelect: function(feat, targetLayer) {
        var activeLayer = targetLayer || lyr_HalteTransjakarta_3;
        var coord = ol.extent.getCenter(feat.getGeometry().getExtent());
        var keys = feat.getKeys();
        popupContent = '<ul><li><table><a><b>' + activeLayer.get('popuplayertitle') + '</b></a>' +
            createPopupField(feat, keys, activeLayer) + '</table></li></ul>';
        popupCoord = coord;
        map.once('postrender', function() {
            updatePopup();
        });
        map.render();
    }
});
map.addControl(searchLayer);

//scalebar
map.addControl(new ol.control.ScaleLine({ units: 'metric' }));

//overview minimap
var overviewMapControl = new ol.control.OverviewMap({
    className: 'ol-overviewmap ol-custom-overviewmap',
    collapsed: true,
    collapsible: true,
    label: '\u00AB',
    collapseLabel: '\u00BB',
    tipLabel: 'Peta Indeks (Mini Map)',
    layers: [
        new ol.layer.Tile({
            source: new ol.source.XYZ({
                url: 'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}'
            })
        })
    ]
});
map.addControl(overviewMapControl);


//layerswitcher

var layerSwitcher = new ol.control.LayerSwitcher({
    activationMode: 'click',
	startActive: true,
	tipLabel: "Daftar Layer & Legenda",
    target: 'top-right-container',
	collapseLabel: '»',
	collapseTipLabel: 'Tutup'
    });
map.addControl(layerSwitcher);
if (window.innerWidth < 520) {
	layerSwitcher.hidePanel();
}

function decorateLayerSwitcherPanel() {
	var panel = layerSwitcher.panel;
	if (!panel) return;
	var ul = panel.querySelector('ul');
	if (!ul || ul.querySelector('.ls-section-title')) return;
	var firstLayer = ul.querySelector('li.layer');
	if (firstLayer) {
		var overlayHead = document.createElement('li');
		overlayHead.className = 'ls-section-title';
		overlayHead.textContent = 'Layer Tematik';
		ul.insertBefore(overlayHead, firstLayer);
	}
	var firstRadio = ul.querySelector('input[type="radio"]');
	if (firstRadio && firstRadio.closest('li.layer')) {
		var baseHead = document.createElement('li');
		baseHead.className = 'ls-section-title ls-section-divider';
		baseHead.textContent = 'Peta Dasar (Basemap)';
		ul.insertBefore(baseHead, firstRadio.closest('li.layer'));
	}
}
if (layerSwitcher.panel) {
	layerSwitcher.panel.addEventListener('rendercomplete', decorateLayerSwitcherPanel);
}
decorateLayerSwitcherPanel();






//attribution
var bottomAttribution = new ol.control.Attribution({
  collapsible: false,
  collapsed: false,
  className: 'bottom-attribution'
});
map.addControl(bottomAttribution);

map.on('rendercomplete', function() {
  var bottomAttributionUl = bottomAttribution.element.querySelector('ul');
  if (bottomAttributionUl && !bottomAttributionUl.querySelector('a[href*="qgis2web"]')) {
    var layerAttrs = Array.from(bottomAttributionUl.querySelectorAll('li'))
      .map(function(li) { return li.innerHTML.trim(); }).filter(Boolean);
    var attribHtml = `
    <a href="https://github.com/qgis2web/qgis2web">qgis2web</a> &middot;
    <a href="https://openlayers.org/">OpenLayers</a> &middot;
    <a href="https://qgis.org/">QGIS</a>`;
    if (layerAttrs.length > 0) { attribHtml += ' &nbsp;|&nbsp; ' + layerAttrs.join(', '); }
    bottomAttributionUl.innerHTML = '<li>' + attribHtml + '</li>';
  }
});


// Disable "popup on hover" or "highlight on hover" if ol-control mouseover
var preDoHover = doHover;
var preDoHighlight = doHighlight;
var isPopupAllActive = false;
document.addEventListener('DOMContentLoaded', function() {
	if (doHover || doHighlight) {
		var controlElements = document.getElementsByClassName('ol-control');
		for (var i = 0; i < controlElements.length; i++) {
			controlElements[i].addEventListener('mouseover', function() { 
				doHover = false;
				doHighlight = false;
			});
			controlElements[i].addEventListener('mouseout', function() {
				doHover = preDoHover;
				if (isPopupAllActive) { return }
				doHighlight = preDoHighlight;
			});
		}
	}
});


//move controls inside containers, in order
    //zoom
    var zoomControl = document.getElementsByClassName('ol-zoom')[0];
    if (zoomControl) {
        topLeftContainerDiv.appendChild(zoomControl);
    }
    //geolocate
    if (typeof geolocateControl !== 'undefined') {
        topLeftContainerDiv.appendChild(geolocateControl);
    }
    //measure
    if (typeof measureControl !== 'undefined') {
        topLeftContainerDiv.appendChild(measureControl);
    }
    //search layer
    var searchLayerControl = document.getElementsByClassName('search-layer')[0];
    if (searchLayerControl) {
        topLeftContainerDiv.appendChild(searchLayerControl);
    }
    //scale line
    var scaleLineControl = document.getElementsByClassName('ol-scale-line')[0];
    if (scaleLineControl) {
        scaleLineControl.className += ' ol-control';
        bottomLeftContainerDiv.appendChild(scaleLineControl);
    }
    //attribution
    var attributionControl = document.getElementsByClassName('bottom-attribution')[0];
    if (attributionControl) {
        bottomRightContainerDiv.appendChild(attributionControl);
    }