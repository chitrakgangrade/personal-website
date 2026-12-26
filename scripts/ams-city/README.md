# The city in the Amsterdam ride

`public/site/city/` holds everything the bike ride (`/amsterdam/ride/`, code in `src/ride`) needs: one file per square of 160 metres, one per day (`canals`, `south`, `east`, each with a `-rain` version), `city.json` and a small map. The files are made once. Run the scripts again only when a route changes. They need Python with shapely, pyproj, numpy, pillow and mapbox_earcut, and a `WORK` folder with `bag/`, `city/`, `pano/` and `ams/` next to each other.

1. `fetch.py` downloads the buildings and trees along the routes. `overpass.txt` and `overpass-extra.txt` are the questions for OpenStreetMap.
2. `pans.py` downloads small versions of the city's street photos. They are only used to read the colour of each house, and are not published.
3. `cexport.py` writes the files. It borrows the part of `pack.py` that reads roads, water and bridges.

- Buildings: [3DBAG](https://3dbag.nl) by tudelft3d and 3DGI, CC BY 4.0, simplified. What stands over the route is lifted, so that you can ride under it.
- Water, roads, bridges, trams and shops: © OpenStreetMap contributors, ODbL.
- Trees and house colours: City of Amsterdam, CC BY 4.0.

Made up: windows, doors, gables, signs, cars, lamps, stalls, where the boats are, and everybody you meet.
