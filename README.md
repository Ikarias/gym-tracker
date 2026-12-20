# Gym Tracker v2.1

Een grafische, zelf-gehoste **Fitness Tracker** die je direct via Docker Compose of Dockhand kunt draaien.

## Nieuw in v2.1
- **Afbeeldingen per apparaat:** Elk apparaat en handgereedschap toont een strakke, offline vector-illustratie op de trainingskaart, in het beheeroverzicht (**Mijn Gym**) en in de log-modal.
- **Uitgebreide lijst (38 standaard items):** Veel meer krachtapparaten, cardio-toestellen en handgereedschappen (o.a. *Squat Rack*, *Smith Machine*, *Lat Pulldown*, *Seated Cable Row*, *Pec Deck*, *StairMaster*, *AirBike*, *SkiErg*, *EZ-Curl Stang*, *Weerstandsbanden*, *Ab Roller*, enz.). Bestaande databases worden bij herstart automatisch aangevuld zonder dat je logs verdwijnen.
- **Zoekbalk in Mijn Gym:** Filter de uitgebreide apparatenlijst direct op naam of categorie.

## Starten met Docker Compose
```bash
docker compose up -d --build
```
