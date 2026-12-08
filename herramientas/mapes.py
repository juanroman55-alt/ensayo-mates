# Genera app/data/mapes.json: los mapas de Espanya i de Catalunya en coordenades SVG ja projectades.
# Només s'executa en preparar la app (la app no es connecta a cap servei).
#
# Fonts (cal descarregar-les a mà a una carpeta de treball, que es passa com a argument):
#   Natural Earth 10m (domini públic): ne_10m_admin_0_countries, ne_10m_admin_1_states_provinces,
#     ne_10m_geography_regions_polys  ->  https://www.naturalearthdata.com
#   HydroRIVERS v1.0, Europa (HydroSHEDS, llicència lliure amb atribució): HydroRIVERS_v10_eu_shp
#     ->  https://www.hydrosheds.org/products/hydrorivers
# Requereix: pyshp i shapely.   Ús:  python herramientas/mapes.py <carpeta-dades>
#
# Els rius es tracen a partir del seu naixement: es pren el tram de HydroRIVERS més proper i se segueix
# riu avall (NEXT_DOWN) fins al mar o fins que s'ajunta amb un riu ja traçat (els afluents s'aturen a la
# confluència). Es comprova que acabi a prop de la desembocadura esperada.
# Les serralades, la Meseta i les unitats de relleu de Catalunya són esquemàtiques (dibuixades a mà en
# latitud i longitud), com als mapes dels llibres de 1r d'ESO.
import json, math, os, sys
import shapefile
from shapely.geometry import shape, Polygon, MultiPolygon, LineString, box, Point
from shapely.ops import unary_union

DATA = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'app', 'data', 'mapes.json')


def reader(name):
    for root, _, files in os.walk(DATA):
        if name + '.shp' in files:
            return shapefile.Reader(os.path.join(root, name), encoding='utf-8', encodingErrors='replace')
    raise SystemExit(f'falta {name}.shp a {DATA}')


class Proj:
    """Equirectangular amb l'escala de longitud corregida a la latitud central."""
    def __init__(self, lon0, lon1, lat0, lat1, width):
        self.lon0, self.lat1 = lon0, lat1
        self.k = math.cos(math.radians((lat0 + lat1) / 2))
        self.s = width / ((lon1 - lon0) * self.k)
        self.w = width
        self.h = round((lat1 - lat0) * self.s, 1)
        self.bbox = box(lon0 - 1, lat0 - 1, lon1 + 1, lat1 + 1)

    def xy(self, lon, lat):
        return ((lon - self.lon0) * self.k * self.s, (self.lat1 - lat) * self.s)


def fmt(v):
    return f'{v:.1f}'.rstrip('0').rstrip('.')


def line_d(P, coords, tol):
    ls = LineString([P.xy(*c) for c in coords]).simplify(tol)
    pts = list(ls.coords)
    return 'M' + 'L'.join(f'{fmt(x)} {fmt(y)}' for x, y in pts)


def poly_d(P, geom, tol, min_area=0.0):
    """Polígon (o multipolígon) en lon/lat -> path SVG, retallat a la vista."""
    geom = geom.intersection(P.bbox)
    polys = [geom] if isinstance(geom, Polygon) else [g for g in getattr(geom, 'geoms', []) if isinstance(g, Polygon)]
    out = []
    for pg in polys:
        rings = [pg.exterior, *pg.interiors]
        for ring in rings:
            ls = Polygon([P.xy(*c) for c in ring.coords])
            if ls.area < min_area:
                continue
            ls = ls.simplify(tol)
            if ls.is_empty:
                continue
            pts = list(ls.exterior.coords)[:-1]
            out.append('M' + 'L'.join(f'{fmt(x)} {fmt(y)}' for x, y in pts) + 'Z')
    return ''.join(out)


def point(P, lon, lat):
    x, y = P.xy(lon, lat)
    return [round(x, 1), round(y, 1)]


# ---------------- dades base ----------------
countries = {}
r = reader('ne_10m_admin_0_countries')
for sr in r.iterShapeRecords():
    d = sr.record.as_dict()
    if d['ADM0_A3'] in ('ESP', 'PRT', 'FRA', 'AND', 'MAR', 'DZA', 'GIB'):
        countries[d['ADM0_A3']] = shape(sr.shape.__geo_interface__)

provinces = {}
r = reader('ne_10m_admin_1_states_provinces')
for sr in r.iterShapeRecords():
    d = sr.record.as_dict()
    if d['iso_a2'] == 'ES':
        provinces[d['name']] = (d['region'], shape(sr.shape.__geo_interface__).buffer(0))
cat_provs = [g for n, (reg, g) in provinces.items() if reg and reg.startswith('Catalu')]
assert len(cat_provs) == 4, len(cat_provs)
catalunya = unary_union([g.buffer(0.0005) for g in cat_provs]).buffer(-0.0005)
# Les altres comunitats veïnes, per dibuixar-les apagades al mapa de Catalunya.
neigh = unary_union([g for n, (reg, g) in provinces.items() if reg and not reg.startswith('Catalu')])

# HydroRIVERS: índex de trams per id i per graella (per trobar el tram més proper a un punt).
print('llegint HydroRIVERS…', file=sys.stderr)
hr = reader('HydroRIVERS_v10_eu')
seg = {}
grid = {}
for sr in hr.iterShapeRecords(bbox=[-10.5, 35, 4.6, 44.5]):
    rec = sr.record
    pts = sr.shape.points
    sid = rec['HYRIV_ID']
    seg[sid] = (rec['NEXT_DOWN'], rec['UPLAND_SKM'], pts, rec['LENGTH_KM'])
    for x, y in pts[:: max(1, len(pts) // 4)]:
        grid.setdefault((int(x * 10), int(y * 10)), set()).add(sid)
print(len(seg), 'trams', file=sys.stderr)


def nearest_seg(lon, lat, min_up):
    best = None
    for dx in range(-2, 3):
        for dy in range(-2, 3):
            for sid in grid.get((int(lon * 10) + dx, int(lat * 10) + dy), ()):
                nd, up, pts, _ = seg[sid]
                if up < min_up:
                    continue
                d = min((x - lon) ** 2 + (y - lat) ** 2 for x, y in pts)
                if best is None or d < best[0]:
                    best = (d, sid)
    assert best, f'cap tram a prop de {lon},{lat}'
    return best[1]


used = {}  # tram -> riu


def trace(rid, src, mouth, min_up=30, stop_at_join=True):
    sid = nearest_seg(*src, min_up)
    coords = []
    km = 0.0
    while sid:
        if stop_at_join and sid in used:
            # afluent: acaba a la confluència (el primer punt del tram del riu principal)
            coords.append(tuple(seg[sid][2][0]))
            break
        used.setdefault(sid, rid)
        nd, up, pts, length = seg[sid]
        coords.extend(tuple(p) for p in (pts if not coords else pts[1:]))
        km += length
        sid = nd if nd in seg else 0
    end = coords[-1]
    dist = math.hypot((end[0] - mouth[0]) * math.cos(math.radians(end[1])), end[1] - mouth[1]) * 111
    assert dist < (50 if rid == 'tajo' else 20), f'{rid}: acaba a {end}, a {dist:.0f} km de la desembocadura esperada {mouth}'
    return coords, km


# ---------------- rius ----------------
# (id, naixement lon/lat, desembocadura o confluència lon/lat)  — els principals primer.
RIVERS_ES = [
    ('tajo', (-1.70, 40.32), (-9.3, 38.69)),
    ('ebre', (-4.18, 43.01), (0.87, 40.72)),
    ('duero', (-2.88, 41.98), (-8.67, 41.14)),
    ('guadiana', (-2.85, 38.95), (-7.40, 37.17)),
    ('guadalquivir', (-2.97, 37.87), (-6.37, 36.79)),
    ('xuquer', (-1.85, 40.37), (-0.25, 39.17)),
    ('mino', (-7.46, 43.17), (-8.87, 41.87)),
    ('segura', (-2.62, 38.07), (-0.65, 38.10)),
    ('turia', (-1.50, 40.42), (-0.32, 39.45)),
    ('llobregat', (2.03, 42.28), (2.14, 41.29)),
    ('ter', (2.26, 42.42), (3.19, 42.03)),
    ('navia', (-7.03, 42.73), (-6.72, 43.54)),
    ('nalon', (-5.23, 43.10), (-6.08, 43.56)),
    ('nervion', (-3.03, 42.97), (-3.05, 43.37)),
    ('bidasoa', (-1.43, 43.18), (-1.79, 43.37)),
]
RIVERS_CAT = [
    ('ebre', (-4.18, 43.01), (0.87, 40.72)),
    ('segre', (2.07, 42.45), (0.28, 41.37)),
    ('nogpal', (0.98, 42.72), (0.88, 41.87)),
    ('nogrib', (0.72, 42.62), (0.69, 41.70)),
    ('garona', (0.96, 42.70), (0.75, 42.95)),
    ('ter', (2.26, 42.42), (3.19, 42.03)),
    ('llobregat', (2.03, 42.28), (2.14, 41.29)),
    ('muga', (2.75, 42.33), (3.12, 42.23)),
    ('fluvia', (2.40, 42.20), (3.11, 42.17)),
    ('tordera', (2.44, 41.77), (2.78, 41.65)),
    ('besos', (2.26, 41.73), (2.23, 41.42)),
    ('francoli', (1.13, 41.40), (1.23, 41.10)),
]

# Vista d'Espanya (península i Balears) i requadre de les Canàries.
PE = Proj(-10.5, 4.5, 35.75, 44.2, 390)
PC = Proj(-18.3, -13.3, 27.5, 29.5, 110)
# Vista de Catalunya.
PK = Proj(0.1, 3.4, 40.48, 42.92, 390)

spain_rivers = {}
spain_info = {}
used.clear()
for rid, src, mouth in RIVERS_ES:
    min_up = 15 if rid in ('nervion', 'bidasoa', 'nalon', 'navia', 'ter', 'llobregat') else 30
    coords, km = trace(rid, src, mouth, min_up=min_up, stop_at_join=False)
    spain_rivers[rid] = line_d(PE, coords, 0.45)
    n = len(coords)
    spain_info[rid] = {
        'src': point(PE, *coords[0]),
        'mouth': point(PE, *coords[-1]),
        'mid': point(PE, *coords[n // 2]),
        'km': round(km),
    }

cat_rivers = {}
cat_info = {}
used.clear()
for rid, src, mouth in RIVERS_CAT:
    if rid == 'garona':
        # el Garona surt de la vista cap a França: es talla al marge de la vista
        sid = nearest_seg(*src, 15)
        coords = []
        while sid and len(coords) < 4000:
            nd, up, pts, _ = seg[sid]
            coords.extend(tuple(p) for p in pts)
            if pts[-1][1] > 42.95:
                break
            sid = nd if nd in seg else 0
        km = 0
    else:
        coords, km = trace(rid, src, mouth, min_up=10)
    # retalla a la vista
    ls = LineString(coords).intersection(box(PK.lon0, 40.48, 3.4, 42.92))
    parts = [ls] if isinstance(ls, LineString) else list(ls.geoms)
    parts = [p for p in parts if not p.is_empty]
    d = ''.join(line_d(PK, list(p.coords), 0.5) for p in parts)
    cat_rivers[rid] = d
    allc = [c for p in parts for c in p.coords]
    n = len(allc)
    cat_info[rid] = {'src': point(PK, *allc[0]), 'mouth': point(PK, *allc[-1]), 'mid': point(PK, *allc[n // 2])}

# ---------------- terra ----------------
spain = countries['ESP']
penin_box = box(-10, 35.8, 4.6, 44)
spain_main = spain.intersection(penin_box)
others = unary_union([countries[k] for k in ('PRT', 'FRA', 'AND', 'MAR', 'DZA', 'GIB')])
canarias = spain.intersection(box(-18.5, 27.4, -13.2, 29.6))

# ---------------- serralades (línia de carena, esquemàtica) ----------------
RANGES = {
    'pirineus': [(-1.7, 43.15), (-0.8, 42.92), (0.0, 42.75), (0.7, 42.65), (1.5, 42.55), (2.2, 42.45), (3.0, 42.45)],
    'cantabrica': [(-7.0, 42.95), (-6.0, 43.0), (-5.0, 43.05), (-4.2, 43.05), (-3.4, 43.1), (-2.4, 43.0)],
    'galaic': [(-8.2, 42.9), (-7.9, 42.4), (-7.3, 42.15), (-6.8, 42.3)],
    'iberic': [(-3.3, 42.15), (-2.6, 41.95), (-1.85, 41.75), (-1.6, 41.0), (-1.4, 40.4), (-0.9, 40.15)],
    'central': [(-6.9, 40.25), (-6.0, 40.3), (-5.2, 40.27), (-4.2, 40.7), (-3.6, 41.05), (-3.0, 41.25)],
    'toledo': [(-6.9, 39.3), (-6.1, 39.3), (-5.4, 39.45), (-4.8, 39.45), (-4.1, 39.5), (-3.6, 39.45)],
    'morena': [(-7.0, 37.95), (-6.0, 38.0), (-5.0, 38.2), (-4.0, 38.4), (-3.0, 38.4), (-2.4, 38.35)],
    'betics': [(-5.5, 36.55), (-4.6, 36.85), (-3.4, 37.05), (-2.4, 37.3), (-1.5, 37.95), (-0.6, 38.55), (0.1, 38.8)],
    'costaneres': [(0.55, 40.8), (0.9, 41.15), (1.5, 41.5), (2.2, 41.72), (2.75, 41.85), (3.05, 41.95)],
}
ranges = {k: line_d(PE, v, 0.3) for k, v in RANGES.items()}
range_label = {k: point(PE, *v[len(v) // 2]) for k, v in RANGES.items()}
# La Meseta: la plataforma alta del centre.
MESETA = [(-6.9, 42.75), (-4.5, 42.85), (-3.2, 42.4), (-2.3, 41.6), (-1.5, 40.8), (-1.5, 39.6), (-2.2, 38.6),
          (-3.5, 38.45), (-5.5, 38.35), (-7.2, 38.6), (-7.1, 39.7), (-6.95, 41.0)]
meseta = poly_d(PE, Polygon(MESETA).intersection(spain_main), 0.3)
# Les depressions de l'Ebre i del Guadalquivir (unitats exteriors), esquemàtiques.
DEPRESSIONS = {
    'debre': [(-2.9, 42.65), (-1.8, 42.6), (-0.6, 42.15), (0.3, 41.85), (0.75, 41.75), (0.75, 41.2), (0.4, 41.05),
              (-0.4, 41.1), (-1.3, 41.5), (-2.2, 42.0), (-2.9, 42.3)],
    'dguadalquivir': [(-3.3, 38.1), (-4.5, 37.95), (-5.8, 37.7), (-6.6, 37.4), (-6.5, 36.95), (-6.0, 36.75), (-5.0, 37.2),
                      (-3.8, 37.55), (-3.2, 37.8)],
}
depressions = {k: poly_d(PE, Polygon(v).intersection(spain_main), 0.3) for k, v in DEPRESSIONS.items()}
dep_label = {k: point(PE, *Polygon(v).representative_point().coords[0]) for k, v in DEPRESSIONS.items()}
meseta_label = point(PE, -4.2, 39.95)

PEAKS_ES = {'mulhacen': (-3.311, 37.053), 'aneto': (0.657, 42.631)}
peaks_es = {k: point(PE, *v) for k, v in PEAKS_ES.items()}
peaks_canarias = {'teide': point(PC, -16.642, 28.272)}

# ---------------- Catalunya: unitats de relleu (esquemàtiques; es retallen amb el contorn) ----------------
UNITS = {
    'pirineu': [(0.0, 43.2), (3.6, 43.2), (3.6, 42.3), (2.85, 42.3), (2.4, 42.36), (1.9, 42.33), (1.4, 42.36), (0.9, 42.33), (0.6, 42.36), (0.0, 42.42)],
    'prepirineu': [(0.0, 42.42), (0.6, 42.36), (0.9, 42.33), (1.4, 42.36), (1.9, 42.33), (2.4, 42.36), (2.55, 42.25), (2.35, 42.1),
                   (1.9, 42.08), (1.4, 42.02), (0.9, 41.98), (0.5, 41.97), (0.0, 41.95)],
    'transversal': [(2.4, 42.36), (2.85, 42.3), (2.85, 42.0), (2.6, 41.85), (2.35, 41.85), (2.35, 42.1), (2.55, 42.25)],
    'central': [(0.0, 41.95), (0.5, 41.97), (0.9, 41.98), (1.4, 42.02), (1.9, 42.08), (2.35, 42.1), (2.35, 41.85), (2.1, 41.78),
                (1.75, 41.68), (1.3, 41.45), (0.95, 41.32), (0.6, 41.15), (0.3, 41.05), (0.0, 41.0)],
    'prelitoral': [(0.0, 41.0), (0.3, 41.05), (0.6, 41.15), (0.95, 41.32), (1.3, 41.45), (1.75, 41.68), (2.1, 41.78), (2.35, 41.85),
                   (2.6, 41.85), (2.6, 41.72), (2.25, 41.6), (1.9, 41.5), (1.5, 41.35), (1.15, 41.2), (0.9, 41.0), (0.7, 40.75), (0.5, 40.4), (0.0, 40.4)],
    'depressio': [(0.5, 40.4), (0.7, 40.75), (0.9, 41.0), (1.15, 41.2), (1.5, 41.35), (1.9, 41.5), (2.25, 41.6), (2.6, 41.72), (2.6, 41.85), (2.85, 42.0), (2.85, 42.3), (3.4, 42.3), (3.4, 42.02),
                  (3.0, 42.02), (2.95, 41.9), (2.75, 41.72), (2.68, 41.62), (2.3, 41.48), (2.0, 41.38), (1.7, 41.27), (1.3, 41.13), (1.05, 40.98), (0.85, 40.7), (0.75, 40.4)],
    'litoral': [(0.75, 40.4), (0.85, 40.7), (1.05, 40.98), (1.3, 41.13), (1.7, 41.27), (2.0, 41.38), (2.3, 41.48), (2.68, 41.62),
                (2.75, 41.72), (2.95, 41.9), (3.0, 42.02), (3.6, 42.02), (3.6, 40.0), (0.75, 40.0)],
}
# Les planes: es dibuixen a sobre (l'Empordà i el delta de l'Ebre).
PLAINS = {
    'emporda': [(2.88, 42.3), (3.4, 42.3), (3.4, 42.03), (3.0, 42.03), (2.88, 42.1)],
    'delta': [(0.62, 40.85), (0.95, 40.85), (0.95, 40.55), (0.55, 40.55)],
}
# Al Camp de Tarragona la Serralada Litoral s'interromp i la Depressió Prelitoral arriba al mar; més al sud
# (Vandellòs, Baix Ebre) és la Prelitoral la que toca el mar.
unit_geom = {k: Polygon(v).intersection(catalunya) for k, v in UNITS.items()}
south = box(-1, 39, 4, 41.2)
camp = box(0.95, 39, 4, 41.2)
west = box(-1, 39, 0.95, 44)
lit_s = unit_geom['litoral'].intersection(south)
unit_geom['litoral'] = unit_geom['litoral'].difference(south)
unit_geom['depressio'] = unit_geom['depressio'].union(lit_s.intersection(camp))
dep_w = unit_geom['depressio'].intersection(west)
unit_geom['depressio'] = unit_geom['depressio'].difference(west)
unit_geom['prelitoral'] = unit_geom['prelitoral'].union(lit_s.difference(camp)).union(dep_w)
cat_units = {k: poly_d(PK, g, 0.4, 4) for k, g in unit_geom.items()}
cat_plains = {k: poly_d(PK, Polygon(v).intersection(catalunya), 0.4, 4) for k, v in PLAINS.items()}

def label_at(P, geom):
    c = geom.representative_point()
    return point(P, c.x, c.y)

# On va el nom de cada unitat (triat a mà perquè no es trepitgin).
UNIT_LABEL = {'pirineu': (1.2, 42.62), 'prepirineu': (1.5, 42.2), 'transversal': (2.2, 42.24), 'central': (1.1, 41.75),
              'prelitoral': (1.0, 41.24), 'depressio': (1.7, 41.34), 'litoral': (2.55, 41.6)}
cat_unit_label = {k: point(PK, *UNIT_LABEL[k]) for k in unit_geom}

PEAKS_CAT = {'estats': (1.398, 42.666), 'pedraforca': (1.703, 42.240), 'montseny': (2.437, 41.775), 'montserrat': (1.812, 41.603)}
peaks_cat = {k: point(PK, *v) for k, v in PEAKS_CAT.items()}
CITIES = {'barcelona': (2.17, 41.39), 'girona': (2.82, 41.98), 'lleida': (0.62, 41.62), 'tarragona': (1.25, 41.12)}
cities = {k: point(PK, *v) for k, v in CITIES.items()}

# Costes de Catalunya: trams del litoral entre dues latituds (de nord a sud).
COASTS = {
    'brava': (42.45, 41.67), 'maresme': (41.67, 41.47), 'barcelona': (41.47, 41.27), 'garraf': (41.27, 41.20),
    'daurada': (41.20, 40.88), 'ebre': (40.88, 40.52),
}
cat_ring = catalunya if isinstance(catalunya, Polygon) else max(catalunya.geoms, key=lambda g: g.area)
sea_side = [c for c in cat_ring.exterior.coords]
cat_coasts = {}
coast_label = {}
for k, (la, lb) in COASTS.items():
    # els punts del contorn a l'est de la línia interior (lon > 0.5) entre les dues latituds i a tocar de mar
    pts = [c for c in sea_side if lb <= c[1] <= la and c[0] > 0.5 and not others.buffer(0.01).contains(Point(c))
           and not neigh.buffer(0.01).contains(Point(c)) and c[0] > (0.55 if la < 41 else 0.9)]
    # el contorn pot venir en ordre qualsevol: es queda el tram continu més llarg
    best, cur = [], []
    idx = [sea_side.index(p) for p in pts]
    for a, p in sorted(zip(idx, pts)):
        if cur and a - cur[-1][0] > 3:
            best = max(best, cur, key=len); cur = []
        cur.append((a, p))
    best = max(best, cur, key=len)
    line = [p for _, p in best]
    cat_coasts[k] = line_d(PK, line, 0.4)
    m = line[len(line) // 2]
    coast_label[k] = point(PK, *m)

# Les costes d'Espanya: trams esquemàtics de litoral (cantàbrica, atlàntica gallega, atlàntica andalusa, mediterrània).
COAST_ES = {
    'cantabrica': [(-7.9, 43.7), (-6.5, 43.57), (-5.5, 43.55), (-4.5, 43.42), (-3.4, 43.42), (-2.2, 43.33), (-1.78, 43.38)],
    'gallega': [(-7.9, 43.75), (-8.9, 43.3), (-9.25, 42.9), (-8.85, 42.25), (-8.87, 41.87)],
    'andalusa': [(-7.4, 37.17), (-6.9, 37.15), (-6.4, 36.8), (-6.2, 36.3), (-5.6, 36.0)],
    'mediterrania': [(-5.4, 36.15), (-4.4, 36.7), (-2.0, 36.75), (-1.0, 37.6), (-0.1, 38.7), (-0.3, 39.4), (0.2, 40.2), (0.9, 40.75), (2.2, 41.4), (3.2, 42.0), (3.17, 42.43)],
}
def real_coast(schematic):
    # el litoral real: la vora de la terra a prop del traç esquemàtic, sense les fronteres
    g = spain_main.boundary.intersection(LineString(schematic).buffer(0.35)).difference(others.buffer(0.03))
    parts = [g] if isinstance(g, LineString) else [p for p in getattr(g, 'geoms', []) if isinstance(p, LineString)]
    return ''.join(line_d(PE, list(p.coords), 0.4) for p in parts if p.length > 0.05)
coasts_es = {k: real_coast(v) for k, v in COAST_ES.items()}
coasts_es_label = {k: point(PE, *v[len(v) // 2]) for k, v in COAST_ES.items()}
POINTS_CAT = {'creus': (3.32, 42.32), 'roses': (3.17, 42.2)}
points_cat = {k: point(PK, *v) for k, v in POINTS_CAT.items()}
# Caps (a la punta) i golfs (al mig del mar de la badia): lon, lat aproximats d'atles.
ACC_ES = {'estaca': (-7.685, 43.79), 'fisterra': (-9.27, 42.885), 'tarifa': (-5.61, 36.0), 'gata': (-2.19, 36.72), 'nau': (0.23, 38.73),
          'biscaia': (-2.6, 43.72), 'cadis': (-6.75, 36.62), 'alacant': (-0.45, 38.3), 'valencia': (-0.1, 39.4)}
ACC_CAT = {'kcreus': (3.32, 42.32), 'kroses': (3.19, 42.17), 'salou': (1.14, 41.06), 'sjordi': (0.95, 40.84)}
acc_es = {k: point(PE, *v) for k, v in ACC_ES.items()}
acc_cat = {k: point(PK, *v) for k, v in ACC_CAT.items()}

# Els mars: on va el nom i on s'encén la llum (el·lipses sota la terra).
def glow(P, lon, lat, rx_deg, ry_deg):
    x, y = P.xy(lon, lat)
    return [round(x), round(y), round(rx_deg * P.k * P.s), round(ry_deg * P.s)]
seas_es = {
    'cantabric': {'label': point(PE, -5.2, 43.95), 'glow': [glow(PE, -4.5, 44.6, 4.2, 0.9)]},
    'atlantic': {'label': point(PE, -10.25, 40.3), 'glow': [glow(PE, -11.2, 40.5, 1.9, 4.5), glow(PE, -7.4, 36.2, 2.2, 0.8)]},
    'mediterrani': {'label': point(PE, 0.96, 37.18), 'glow': [glow(PE, 2.0, 39.4, 2.6, 2.3), glow(PE, -2.5, 36.0, 2.6, 0.6)]},
}
seas_cat = {
    'mediterrani': {'label': point(PK, 2.0, 40.95), 'glow': [glow(PK, 2.6, 41.0, 1.5, 0.9)]},
}

out = {
    '_fonts': 'Natural Earth (domini públic) · HydroRIVERS / HydroSHEDS (Lehner i Grill, 2013) · relleu esquemàtic propi',
    'espanya': {
        'w': PE.w, 'h': PE.h,
        'terra': poly_d(PE, spain_main, 0.35, 1.5),
        'altres': poly_d(PE, others, 0.6, 3),
        'rius': spain_rivers, 'riusInfo': spain_info,
        'serralades': ranges, 'serraladesLabel': range_label, 'meseta': meseta,
        'cims': peaks_es, 'costes': coasts_es, 'costesLabel': coasts_es_label, 'accidents': acc_es, 'mars': seas_es,
        'depressions': depressions, 'depressionsLabel': dep_label, 'mesetaLabel': meseta_label,
        'canaries': {'w': PC.w, 'h': PC.h, 'terra': poly_d(PC, canarias, 0.3, 0.3), 'cims': peaks_canarias},
    },
    'catalunya': {
        'w': PK.w, 'h': PK.h,
        'terra': poly_d(PK, catalunya, 0.35),
        'altres': poly_d(PK, unary_union([neigh, others]).difference(catalunya.buffer(0.002)), 0.6, 4),
        'rius': cat_rivers, 'riusInfo': cat_info,
        'unitats': cat_units, 'unitatsLabel': cat_unit_label, 'planes': cat_plains,
        'cims': peaks_cat, 'ciutats': cities, 'mars': seas_cat, 'punts': points_cat, 'accidents': acc_cat, 'costes': cat_coasts, 'costesLabel': coast_label,
    },
}
with open(OUT, 'w', encoding='utf-8') as fh:
    json.dump(out, fh, ensure_ascii=False, separators=(',', ':'))
print('escrit', OUT, os.path.getsize(OUT), 'bytes', file=sys.stderr)
for rid, info in spain_info.items():
    print(rid, info['km'], 'km', file=sys.stderr)
