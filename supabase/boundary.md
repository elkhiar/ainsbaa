# Importer le périmètre et les quartiers

Le contour doit être un `MultiPolygon` en WGS84 (EPSG:4326), par exemple exporté en GeoJSON.

```sql
insert into boundary (id, geom, source)
values (1, st_multi(st_setsrid(st_geomfromgeojson('<GEOMETRIE GEOJSON>'), 4326)), 'OpenStreetMap / arrondissement')
on conflict (id) do update set geom = excluded.geom, source = excluded.source;

update zones set geom = st_multi(st_setsrid(st_geomfromgeojson('<GEOMETRIE DU QUARTIER>'), 4326)) where id = 'beausite';
```

Les contours des quartiers sont facultatifs : sans eux, le quartier d'un signalement reste « non déterminé ».
