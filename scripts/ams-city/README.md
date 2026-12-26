# The real streets in the Amsterdam guide

`public/site/city/<day>.bin` holds the city along one day's route. `fetch.py` downloads the sources and `pack.py` makes the files. Run them again only when a route changes (needs Python with shapely, pyproj, numpy and mapbox_earcut, plus the route files from OpenStreetMap routing).

- Buildings: [3DBAG](https://3dbag.nl) by tudelft3d and 3DGI, CC BY 4.0. Simplified, and pieces over the bike route are lifted so that you can ride under them.
- Water, roads, bridges and parks: © OpenStreetMap contributors, ODbL.
- Trees: City of Amsterdam, open data.

Colours, windows, houseboat positions and people are made up.
