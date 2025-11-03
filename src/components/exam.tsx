import { useEffect, useRef, useState } from "react";
import "./App.css";

export default function MapsIndoorsApp() {
  const mapRef = useRef(null);
  const mapsIndoorsInstanceRef = useRef(null);
  const mapViewInstanceRef = useRef(null);
  const directionsRendererRef = useRef(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);

  const [currentView, setCurrentView] = useState("search"); // 'search', 'details', 'directions'
  const [currentDetailsLocation, setCurrentDetailsLocation] = useState(null);

  const [originQuery, setOriginQuery] = useState("");
  const [originResults, setOriginResults] = useState([]);
  const [selectedOrigin, setSelectedOrigin] = useState(null);
  const [selectedDestination, setSelectedDestination] = useState(null);
  const [currentRoute, setCurrentRoute] = useState(null);
  const [stepInfo, setStepInfo] = useState("");

  useEffect(() => {
    // Initialize MapsIndoors
    const initMap = async () => {
      const mapViewOptions = {
        accessToken:
          "pk.eyJ1IjoiaXNpYWthYWJkIiwiYSI6ImNtaDdjeDd5dDBpenIyc3NieDMya251MDEifQ.LTGCS1cQJ6B6fcyGliaIeg",
        element: mapRef.current,
        center: { lng: -97.74204591828197, lat: 30.36022358949809 },
        zoom: 17,
        maxZoom: 22,
        mapsIndoorsTransitionLevel: 16,
      };

      window.mapsindoors.MapsIndoors.setMapsIndoorsApiKey(
        "02c329e6777d431a88480a09"
      );

      const mapViewInstance = new window.mapsindoors.mapView.MapboxV3View(
        mapViewOptions
      );
      mapViewInstanceRef.current = mapViewInstance;

      const mapsIndoorsInstance = new window.mapsindoors.MapsIndoors({
        mapView: mapViewInstance,
        venue: "dfea941bb3694e728df92d3d",
      });
      mapsIndoorsInstanceRef.current = mapsIndoorsInstance;

      // Floor Selector
      const floorSelectorElement = document.createElement("div");
      new window.mapsindoors.FloorSelector(
        floorSelectorElement,
        mapsIndoorsInstance
      );

      const mapboxInstance = mapViewInstance.getMap();
      mapboxInstance.addControl(
        {
          onAdd: function () {
            return floorSelectorElement;
          },
          onRemove: function () {
            floorSelectorElement.parentNode?.removeChild(floorSelectorElement);
          },
        },
        "top-right"
      );

      // Handle location clicks
      mapsIndoorsInstance.on("click", (location) => {
        if (location && location.id) {
          mapsIndoorsInstance.goTo(location);
          mapsIndoorsInstance.setFloor(location.properties.floor);
          mapsIndoorsInstance.selectLocation(location);
          setCurrentDetailsLocation(location);
          setCurrentView("details");
        }
      });
    };

    if (window.mapsindoors && window.mapboxgl) {
      initMap();
    }

    return () => {
      if (mapsIndoorsInstanceRef.current) {
        mapsIndoorsInstanceRef.current.deselectLocation();
      }
    };
  }, []);

  // Search functionality
  useEffect(() => {
    const performSearch = async () => {
      const mapsIndoorsInstance = mapsIndoorsInstanceRef.current;
      if (!mapsIndoorsInstance) return;

      mapsIndoorsInstance.highlight();
      mapsIndoorsInstance.deselectLocation();

      if (searchQuery.length < 3) {
        setShowSearchResults(false);
        setSearchResults([]);
        return;
      }

      const currentVenue = mapsIndoorsInstance.getVenue();
      const searchParameters = {
        q: searchQuery,
        venue: currentVenue ? currentVenue.name : undefined,
      };

      try {
        const locations =
          await window.mapsindoors.services.LocationsService.getLocations(
            searchParameters
          );

        if (locations.length === 0) {
          setSearchResults([
            { id: "no-results", properties: { name: "No results found" } },
          ]);
        } else {
          setSearchResults(locations);
          mapsIndoorsInstance.highlight(
            locations.map((location) => location.id)
          );
        }
        setShowSearchResults(true);
      } catch (error) {
        console.error("Error fetching locations:", error);
        setSearchResults([
          { id: "error", properties: { name: "Error performing search." } },
        ]);
        setShowSearchResults(true);
      }
    };

    performSearch();
  }, [searchQuery]);

  // Origin search functionality
  useEffect(() => {
    const performOriginSearch = async () => {
      const mapsIndoorsInstance = mapsIndoorsInstanceRef.current;
      if (!mapsIndoorsInstance) return;

      if (originQuery.length < 3) {
        setOriginResults([]);
        return;
      }

      const currentVenue = mapsIndoorsInstance.getVenue();
      const searchParameters = {
        q: originQuery,
        venue: currentVenue ? currentVenue.name : undefined,
      };

      try {
        const locations =
          await window.mapsindoors.services.LocationsService.getLocations(
            searchParameters
          );

        if (locations.length === 0) {
          setOriginResults([
            { id: "no-results", properties: { name: "No results found" } },
          ]);
        } else {
          setOriginResults(locations);
        }
      } catch (error) {
        console.error("Error fetching origin locations:", error);
      }
    };

    performOriginSearch();
  }, [originQuery]);

  const handleLocationClick = (location) => {
    if (
      !location ||
      !location.id ||
      location.id === "no-results" ||
      location.id === "error"
    )
      return;

    const mapsIndoorsInstance = mapsIndoorsInstanceRef.current;
    if (!mapsIndoorsInstance) return;

    mapsIndoorsInstance.goTo(location);
    mapsIndoorsInstance.setFloor(location.properties.floor);
    mapsIndoorsInstance.selectLocation(location);

    setCurrentDetailsLocation(location);
    setCurrentView("details");
  };

  const handleGetDirections = () => {
    if (currentDetailsLocation) {
      setSelectedDestination(currentDetailsLocation);
      setSelectedOrigin(null);
      setOriginQuery("");
      setOriginResults([]);
      setCurrentRoute(null);
      setStepInfo("");
      setCurrentView("directions");
    }
  };

  const handleOriginSelect = (location) => {
    if (location.id === "no-results") return;
    setSelectedOrigin(location);
    setOriginQuery(location.properties.name);
    setOriginResults([]);
  };

  const handleShowRoute = async () => {
    if (!selectedOrigin || !selectedDestination) {
      setStepInfo("Please select both origin and destination.");
      return;
    }

    const origin = {
      lat: selectedOrigin.properties.anchor.coordinates[1],
      lng: selectedOrigin.properties.anchor.coordinates[0],
      floor: selectedOrigin.properties.floor,
    };

    const destination = {
      lat: selectedDestination.properties.anchor.coordinates[1],
      lng: selectedDestination.properties.anchor.coordinates[0],
      floor: selectedDestination.properties.floor,
    };

    const directionsService =
      new window.mapsindoors.services.DirectionsService();
    const route = await directionsService.getRoute({ origin, destination });
    setCurrentRoute(route);

    if (directionsRendererRef.current) {
      directionsRendererRef.current.setVisible(false);
    }

    const directionsRenderer =
      new window.mapsindoors.directions.DirectionsRenderer({
        mapsIndoors: mapsIndoorsInstanceRef.current,
        fitBounds: true,
        strokeColor: "#4285f4",
        strokeWeight: 5,
      });
    directionsRendererRef.current = directionsRenderer;

    await directionsRenderer.setRoute(route);
    directionsRenderer.setStepIndex(0, 0);
    updateStepInfo(directionsRenderer, route);
  };

  const updateStepInfo = (renderer, route) => {
    if (!route?.legs?.length) return;

    const currentLegIndex = renderer.getLegIndex();
    const currentStepIndex = renderer.getStepIndex();
    const legs = route.legs;
    const steps = legs[currentLegIndex].steps;

    if (steps.length === 0) {
      setStepInfo("");
      return;
    }

    setStepInfo(
      `Leg ${currentLegIndex + 1} of ${legs.length}, Step ${
        currentStepIndex + 1
      } of ${steps.length}`
    );
  };

  const handlePreviousStep = () => {
    const renderer = directionsRendererRef.current;
    if (!renderer) return;

    renderer.previousStep();
    updateStepInfo(renderer, currentRoute);
  };

  const handleNextStep = () => {
    const renderer = directionsRendererRef.current;
    if (!renderer) return;

    renderer.nextStep();
    updateStepInfo(renderer, currentRoute);
  };

  const handleCloseDetails = () => {
    const mapsIndoorsInstance = mapsIndoorsInstanceRef.current;
    if (mapsIndoorsInstance) {
      mapsIndoorsInstance.deselectLocation();
    }
    setCurrentView("search");
  };

  const handleCloseDirections = () => {
    if (directionsRendererRef.current) {
      directionsRendererRef.current.setVisible(false);
    }
    setCurrentView("details");
  };

  const isPrevDisabled = () => {
    const renderer = directionsRendererRef.current;
    if (!renderer || !currentRoute) return true;
    return renderer.getLegIndex() === 0 && renderer.getStepIndex() === 0;
  };

  const isNextDisabled = () => {
    const renderer = directionsRendererRef.current;
    if (!renderer || !currentRoute?.legs) return true;
    const legs = currentRoute.legs;
    const currentLegIndex = renderer.getLegIndex();
    const currentStepIndex = renderer.getStepIndex();
    const steps = legs[currentLegIndex]?.steps || [];
    return (
      currentLegIndex === legs.length - 1 &&
      currentStepIndex === steps.length - 1
    );
  };

  return (
    <div className="maps-container">
      <div ref={mapRef} className="map"></div>

      <div className="panel">
        {/* Search UI */}
        {currentView === "search" && (
          <div className="flex-column">
            <input
              type="text"
              className="search-input"
              placeholder="Search for a location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {showSearchResults && (
              <ul className="search-results">
                {searchResults.map((location) => (
                  <li
                    key={location.id}
                    onClick={() => handleLocationClick(location)}
                    style={{
                      cursor:
                        location.id === "no-results" || location.id === "error"
                          ? "default"
                          : "pointer",
                    }}
                  >
                    {location.properties.name}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Details UI */}
        {currentView === "details" && currentDetailsLocation && (
          <div>
            <h3 className="details-name">
              {currentDetailsLocation.properties.name}
            </h3>
            <p className="details-description">
              {currentDetailsLocation.properties.description ||
                "No description available."}
            </p>
            <button
              className="details-button details-action-button"
              onClick={handleGetDirections}
            >
              Get Directions
            </button>
            <button className="details-button" onClick={handleCloseDetails}>
              Close
            </button>
          </div>
        )}

        {/* Directions UI */}
        {currentView === "directions" && (
          <div className="flex-column">
            <h3>Directions</h3>
            <div className="directions-inputs">
              <input
                type="text"
                placeholder="Choose origin..."
                value={originQuery}
                onChange={(e) => setOriginQuery(e.target.value)}
              />
              {originResults.length > 0 && (
                <ul className="directions-results-list">
                  {originResults.map((location) => (
                    <li
                      key={location.id}
                      onClick={() => handleOriginSelect(location)}
                    >
                      {location.properties.name}
                    </li>
                  ))}
                </ul>
              )}
              <input
                type="text"
                placeholder="Choose destination..."
                value={selectedDestination?.properties.name || ""}
                disabled
              />
            </div>
            <button
              className="details-button details-action-button"
              onClick={handleShowRoute}
            >
              Show Route
            </button>
            <div className="directions-step-nav">
              <span className="step-indicator">{stepInfo}</span>
              <button
                className="details-button"
                onClick={handlePreviousStep}
                disabled={isPrevDisabled()}
              >
                Previous
              </button>
              <button
                className="details-button"
                onClick={handleNextStep}
                disabled={isNextDisabled()}
              >
                Next
              </button>
            </div>
            <button className="details-button" onClick={handleCloseDirections}>
              Close Directions
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
