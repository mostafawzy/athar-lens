const places = {
  gem: ['Grand Egyptian Museum','المتحف المصري الكبير','museum','cairo',[29.994,31.120],'Start with the Grand Stairs and check what your ticket includes.','https://tickets.gem.eg/rvmp'],
  cairo: ['Egyptian Museum, Tahrir','المتحف المصري بالتحرير','museum','cairo',[30.048,31.234],'Explore the historic collection in downtown Cairo.','https://egymonuments.gov.eg/en/museums/egyptian-museum/'],
  nmec: ['National Museum of Egyptian Civilization','المتحف القومي للحضارة المصرية','museum','cairo',[30.008,31.249],'Explore Egyptian history and the Royal Mummies Gallery.','https://nmec.gov.eg/new-home/'],
  saqqara: ['Saqqara','سقارة','site','cairo',[29.871,31.216],'Explore the necropolis and the Step Pyramid complex. This is also the findspot recorded for the shabti below.','https://egymonuments.gov.eg/en/archaeological-sites/saqqara/'],
  meir: ['Meir','مير','site','middle',[27.452,30.754],'Approximate area of the archaeological site where the Met records the hippopotamus was found.','https://www.metmuseum.org/art/collection/search/544227'],
  met: ['The Met, New York','متحف المتروبوليتان','museum','abroad',[40.779,-73.963],'The holding institution for both objects in this sample collection. Check the object records for display status.','https://www.metmuseum.org/visit']
};
const objects = [
  {id:'hippo', name:'Hippopotamus (“William”)', ar:'فرس النهر «ويليام»', keywords:'hippo blue figurine تمثال فرس النهر ازرق دفن', period:'middle', type:'animal',date:'ca. 1961–1878 BCE',from:'meir',to:'met',number:'17.9.1',source:'https://www.metmuseum.org/art/collection/search/544227'},
  {id:'shabti', name:'Shabti', ar:'تمثال الأوشابتي', keywords:'ushabti ushebti funerary figurine شابتي تمثال مقبرة جنائزي',period:'new',type:'shabti',date:'ca. 1300–1080 BCE',from:'saqqara',to:'met',number:'26.2.33',source:'https://www.metmuseum.org/art/collection/search/569784'}
];
const trails = {pyramids:['gem','saqqara'],cairo:['cairo','nmec']};
const visitStops = ['gem','cairo','nmec','saqqara'];
const byId = id => document.getElementById(id);
const controls = byId('atlas-controls');
const dialog = byId('atlas-dialog');
const L = window.L;
const map = L?.map('heritage-map',{scrollWheelZoom:false}).setView([29.94,31.23],10);
const overlay = map && L.layerGroup().addTo(map);
if (map) {
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
} else {
  byId('heritage-map').classList.add('map-unavailable');
  byId('heritage-map').textContent = 'Map tiles could not load. Explore the places using the list.';
}
function readList(key, valid) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(value) ? [...new Set(value.filter(id => valid.includes(id)))] : [];
  } catch { return []; }
}
function persist(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Private browsing can disable storage. */ }
}
let saved = readList('athar.saved', objects.map(object => object.id));
const route = new URLSearchParams(location.search).get('trail');
let stops = route === null ? readList('athar.stops',visitStops) : [...new Set(route.split(',').filter(id => visitStops.includes(id)))];
let selected = 'gem';
let journey = null;
let showingRoute = false;
const markerStyle = (id, index) => ({radius:index >= 0 ? 10 : 8, weight:2, color:'#fffdf5', fillColor:places[id][2] === 'museum' ? '#375b61' : '#97592c', fillOpacity:1});
const official = id => '<a href="' + places[id][6] + '" target="_blank" rel="noopener">Official information</a>';
function directions(ids) {
  const points = ids.map(id => places[id][4].join(','));
  const params = new URLSearchParams({api:'1',destination:points.at(-1)});
  if (points.length > 1) params.set('origin',points[0]);
  if (points.length > 2) params.set('waypoints',points.slice(1,-1).join('|'));
  return 'https://www.google.com/maps/dir/?' + params;
}
function matchesPeriod(object) {
  const period = byId('atlas-period').value;
  const type = byId('atlas-type').value;
  return (period === 'all' || object.period === period) && (type === 'all' || object.type === type);
}
function renderMap() {
  const layer = byId('atlas-layer').value;
  const region = byId('atlas-region').value;
  const matchesRegion = id => region === 'all' || places[id][3] === region;
  const paths = objects.filter(object => matchesPeriod(object) && (!journey || journey === object.id) && (matchesRegion(object.from) || matchesRegion(object.to)));
  let ids = layer === 'journey'
    ? [...new Set(paths.flatMap(object => [object.from, object.to]))]
    : Object.keys(places).filter(id => matchesRegion(id) && (layer === 'all' || places[id][2] === layer));
  if (showingRoute) ids = stops;
  if (!ids.includes(selected)) selected = ids[0];
  overlay?.clearLayers();
  for (const id of ids) {
    if (!overlay) continue;
    const index = showingRoute ? stops.indexOf(id) : -1;
    L.circleMarker(places[id][4],markerStyle(id,index)).addTo(overlay)
      .bindTooltip(index >= 0 ? (index + 1) + '. ' + places[id][0] : places[id][0])
      .on('click',() => selectPlace(id));
  }
  if (overlay && layer === 'journey' && !showingRoute) {
    for (const object of paths) {
      L.polyline([places[object.from][4],places[object.to][4]],{color:'#8a4f23',dashArray:'5 7',weight:2}).addTo(overlay).bindTooltip(object.name);
    }
  }
  if (overlay && showingRoute && stops.length > 1) {
    L.polyline(stops.map(id => places[id][4]),{color:'#375b61',dashArray:'5 7'}).addTo(overlay).bindTooltip('Stop order · schematic');
  }
  if (map && ids.length) {
    const focus = layer === 'journey' || showingRoute || region !== 'all' ? ids : ids.filter(id => places[id][3] === 'cairo');
    map.fitBounds((focus.length ? focus : ids).map(id => places[id][4]),{padding:[30,30],maxZoom:11});
  }
  byId('place-list').innerHTML = ids.map(id => '<button data-place="' + id + '">' + places[id][0] + '</button>').join('');
  selectPlace(selected);
}
function selectPlace(id, pan = false) {
  selected = id;
  document.querySelectorAll('[data-place]').forEach(button => button.setAttribute('aria-pressed',button.dataset.place === id));
  if (!id) {
    byId('atlas-place').textContent = 'No matching places. Try changing a filter.';
    return;
  }
  const [name,ar,kind,region,point,guide] = places[id];
  if (pan) map?.panTo(point);
  const related = objects.filter(object => object.from === id || object.to === id);
  byId('atlas-place').innerHTML = '<p class="eyebrow">' + (kind === 'museum' ? 'MUSEUM' : 'ARCHAEOLOGICAL SITE') + '</p><h3>' + name + '</h3><p lang="ar" dir="auto">' + ar + '</p><p>' + guide + '</p><div class="atlas-pills">' + official(id) + ' <a target="_blank" rel="noopener" href="' + directions([id]) + '">Directions</a></div>' +
    (related.length ? '<div class="atlas-pills">' + related.map(object => '<button data-details="' + object.id + '">' + object.name + '</button>').join('') + '</div>' : '') +
    (visitStops.includes(id) ? '<button class="atlas-button" data-stop-add="' + id + '">Add to itinerary</button>' : '');
}
function facts(object) {
  return '<dl class="atlas-facts"><dt>Findspot</dt><dd>' + places[object.from][0] + '</dd><dt>Held by</dt><dd>' + places[object.to][0] + '</dd><dt>Material</dt><dd>Faience</dd><dt>Accession</dt><dd>' + object.number + '</dd></dl><a href="' + object.source + '" target="_blank" rel="noopener">View museum record and display status</a>';
}
function card(object) {
  return '<article class="atlas-panel"><div class="atlas-object-image ' + object.id + '" role="img" aria-label="Illustration of ' + object.name + '"></div><p class="atlas-meta">Illustration · ' + object.date + '</p><h3>' + object.name + '</h3><p lang="ar" dir="auto">' + object.ar + '</p>' + facts(object) + '<p class="atlas-pills"><button data-inspect="' + object.id + '">Inspect in explorer</button><button data-journey="' + object.id + '">Trace on map</button><button data-save="' + object.id + '" aria-pressed="' + saved.includes(object.id) + '">' + (saved.includes(object.id) ? 'Saved' : 'Save artifact') + '</button><button data-compare>Compare objects</button></p></article>';
}
function normalize(value) {
  return value.toLowerCase().normalize('NFKD').replace(/\p{Mark}/gu,'').replace(/ة/g,'ه').trim();
}
function renderObjects() {
  const terms = normalize(byId('atlas-query').value).split(/\s+/).filter(Boolean);
  const visible = objects.filter(object => {
    const searchable = normalize([object.name,object.ar,object.keywords,object.number,'faience فيانس',places[object.from][0],places[object.from][1]].join(' '));
    return matchesPeriod(object) && terms.every(term => searchable.includes(term));
  });
  byId('artifact-cards').innerHTML = visible.map(card).join('') || '<p>No matching objects. Try a different term or period.</p>';
  byId('saved-count').textContent = '(' + saved.length + ')';
  byId('saved-artifacts').innerHTML = saved.map(id => '<p><button class="atlas-button" data-details="' + id + '">' + objects.find(object => object.id === id).name + '</button></p>').join('') || '<p>Saved objects will appear here.</p>';
  document.querySelectorAll('[data-period]').forEach(button => button.setAttribute('aria-pressed', button.dataset.period === byId('atlas-period').value));
}
function renderPlanner() {
  persist('athar.stops',stops);
  byId('planner-stops').innerHTML = stops.length ? '<ol>' + stops.map((id,index) => '<li><strong>' + places[id][0] + '</strong><p>' + official(id) + '</p><div class="atlas-pills"><button data-up="' + index + '"' + (index === 0 ? ' disabled' : '') + '>Move earlier</button><button data-remove="' + id + '">Remove</button></div></li>').join('') + '</ol>' : '<p>Add a stop or choose a trail to get started.</p>';
  byId('planner-actions').innerHTML = stops.length ? '<button data-route>Show on map</button><button data-share>Share itinerary</button><a class="atlas-button" href="' + directions(stops) + '" target="_blank" rel="noopener">Open directions</a>' : '';
  if (showingRoute) renderMap();
}
function addStop(id) {
  if (!stops.includes(id)) stops.push(id);
  renderPlanner();
  byId('planner-status').textContent = places[id][0] + ' is on your itinerary.';
}
function showDialog(list) {
  byId('atlas-dialog-content').innerHTML = '<h2 id="dialog-title">' + (list.length === 1 ? list[0].name : 'Compare artifacts') + '</h2><div class="atlas-cards">' + list.map(card).join('') + '</div>';
  if (!dialog.open) dialog.showModal();
}
controls.addEventListener('change',() => {
  journey = null;
  showingRoute = false;
  renderMap();
  renderObjects();
});
byId('atlas-query').addEventListener('input',renderObjects);
byId('planner-place').innerHTML = visitStops.map(id => '<option value="' + id + '">' + places[id][0] + '</option>').join('');
byId('planner-form').addEventListener('submit',event => {
  event.preventDefault();
  addStop(byId('planner-place').value);
});
document.addEventListener('click',async event => {
  const button = event.target.closest('button');
  if (!button) return;
  const data = button.dataset;
  if (data.place) selectPlace(data.place,true);
  if (data.period) {
    byId('atlas-period').value = data.period;
    controls.dispatchEvent(new Event('change'));
  }
  if (data.details) showDialog(objects.filter(object => object.id === data.details));
  if ('compare' in data) showDialog(objects);
  if (data.save) {
    saved = saved.includes(data.save) ? saved.filter(id => id !== data.save) : [...saved,data.save];
    persist('athar.saved',saved);
    const openObjects = [...dialog.querySelectorAll('[data-save]')].map(control => control.dataset.save);
    renderObjects();
    if (dialog.open) showDialog(objects.filter(object => openObjects.includes(object.id)));
    const scope = dialog.open ? dialog : byId('artifact-cards');
    scope.querySelector('[data-save="' + data.save + '"]')?.focus();
  }
  if (data.inspect) {
    if (dialog.open) dialog.close();
    const index = objects.findIndex(object => object.id === data.inspect);
    document.querySelector('[data-mode="display"]').click();
    const region = document.querySelector('.region[data-id="' + index + '"]');
    region.click();
    region.focus({preventScroll:true});
    byId('photo-lab').scrollIntoView();
  }
  if (data.journey) {
    const object = objects.find(item => item.id === data.journey);
    if (dialog.open) dialog.close();
    showingRoute = false;
    journey = object.id;
    selected = object.from;
    for (const filter of ['region','period','type']) byId('atlas-' + filter).value = 'all';
    byId('atlas-layer').value = 'journey';
    renderMap();
    renderObjects();
    byId('map-title').focus({preventScroll:true});
    byId('map-section').scrollIntoView();
  }
  if (data.stopAdd) {
    addStop(data.stopAdd);
    byId('planner-title').focus({preventScroll:true});
    byId('planner').scrollIntoView();
  }
  if (data.trail) {
    stops = [...trails[data.trail]];
    renderPlanner();
    byId('planner-status').textContent = 'Trail added. You can edit the stop order.';
  }
  if (data.remove) {
    stops = stops.filter(id => id !== data.remove);
    renderPlanner();
    byId('planner-status').textContent = places[data.remove][0] + ' removed.';
  }
  if ('up' in data && Number(data.up) > 0) {
    const index = Number(data.up);
    [stops[index-1],stops[index]] = [stops[index],stops[index-1]];
    renderPlanner();
    byId('planner-status').textContent = 'Stop order updated.';
  }
  if ('route' in data) {
    showingRoute = true;
    renderMap();
    byId('map-title').focus({preventScroll:true});
    byId('map-section').scrollIntoView();
  }
  if ('share' in data) {
    const url = new URL(location.href);
    url.searchParams.set('trail',stops.join(','));
    url.hash = 'planner';
    try {
      await navigator.clipboard.writeText(url.href);
      byId('planner-status').textContent = 'Itinerary link copied.';
    } catch {
      const link = document.createElement('a');
      link.href = url.href;
      link.textContent = 'Open shareable itinerary';
      byId('planner-status').replaceChildren(link);
    }
  }
});
renderObjects();
renderMap();
renderPlanner();
