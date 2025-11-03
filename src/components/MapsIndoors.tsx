import { useState } from "react";
import { useRef } from "react";
import { useEffect } from "react";
import { LatLngLiteral, Location, Route } from "../types/mapsindoors.types";
import { useSearchParams } from "react-router-dom";

// TypeScript declarations for global libraries
declare global {
  interface Window {
    mapsindoors: any;
    mapboxgl: any;
  }
}

function MapsIndoors() {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapViewInstanceRef = useRef<any>(null);
  const mapsIndoorsInstanceRef = useRef<any>(null);
  const mapboxInstanceRef = useRef<any>(null);
  //   const floorSelectorRef = useRef<HTMLDivElement>(null);
  const directionsRendererRef = useRef<any>(null);

  const [searchParams] = useSearchParams();

  const originLocationId = searchParams.get("origin");
  const destinationLocationId = searchParams.get("destination");
  const venueId = searchParams.get("venue");

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Location[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [currentView, setCurrentView] = useState("search"); // 'search', 'details', 'directions'
  const [currentDetailsLocation, setCurrentDetailsLocation] =
    useState<Location | null>(null);

  const [originQuery, setOriginQuery] = useState("");
  const [originResults, setOriginResults] = useState([]);
  const [selectedOrigin, setSelectedOrigin] = useState<Location | null>(null);
  const [selectedDestination, setSelectedDestination] =
    useState<Location | null>(null);
  const [currentRoute, setCurrentRoute] = useState<Route | null>(null);
  const [stepInfo, setStepInfo] = useState("");

  /** Handle Location Clicks **/
  const handleLocationClick = (location: Location) => {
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

  const handleOriginSelect = (location: Location) => {
    if (location.id === "no-results" || !location.id) return;
    setSelectedOrigin(location);
    setOriginQuery(location.properties.name);
    setOriginResults([]);
  };

  async function showDirections({
    origin,
    destination,
  }: {
    origin: LatLngLiteral;
    destination: LatLngLiteral;
  }) {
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
  }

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

    showDirections({ origin, destination });
  };

  const updateStepInfo = (renderer: any, route: any) => {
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

  async function NavigateFromUrlParams(
    originId: string,
    destinationId: string
  ) {
    try {
      const locations =
        await window.mapsindoors.services.LocationsService.getLocations({
          ids: [originId, destinationId],
        });
      const originLocation = locations.find(
        (loc: Location) => loc.id === originId
      );
      const destinationLocation = locations.find(
        (loc: Location) => loc.id === destinationId
      );
      if (originLocation && destinationLocation) {
        setCurrentDetailsLocation(destinationLocation);
        setSelectedDestination(destinationLocation);
        setSelectedOrigin(originLocation);
        setOriginQuery(originLocation.properties.name);
        setOriginResults([]);
        setCurrentRoute(null);
        setStepInfo("");
        setCurrentView("directions");
        // showDirectionsPanel(destinationLocation);
        // selectedOrigin = originLocation;
        // selectedDestination = destinationLocation;
        // originInputElement.value = originLocation.properties.name;
        // destinationInputElement.value = destinationLocation.properties.name;
        await showDirections({
          origin: {
            lat: originLocation.properties.anchor.coordinates[1],
            lng: originLocation.properties.anchor.coordinates[0],
            floor: originLocation.properties.floor,
          },
          destination: {
            lat: destinationLocation.properties.anchor.coordinates[1],
            lng: destinationLocation.properties.anchor.coordinates[0],
            floor: destinationLocation.properties.floor,
          },
        });
      }
    } catch (error) {
      console.error("Error fetching locations for navigation:", error);
    }
  }

  async function NavigateFromUCurrentLocation(destinationId: string) {
    try {
      const locations =
        await window.mapsindoors.services.LocationsService.getLocations({
          ids: [destinationId],
        });

      const destinationLocation = locations.find(
        (loc: Location) => loc.id === destinationId
      );
      if (destinationLocation) {
        setCurrentDetailsLocation(destinationLocation);
        setSelectedDestination(destinationLocation);
        setOriginResults([]);
        setCurrentRoute(null);
        setStepInfo("");
        setCurrentView("directions");
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(async (position) => {
            const userLocation = {
              lat: position.coords.latitude,
              lng: position.coords.longitude,
              floor: 0, // Assuming ground floor; modify as needed
            };
            await showDirections({
              origin: userLocation,
              destination: {
                lat: destinationLocation.properties.anchor.coordinates[1],
                lng: destinationLocation.properties.anchor.coordinates[0],
                floor: destinationLocation.properties.floor,
              },
            });
          });
        } else {
          console.error("Geolocation is not supported by this browser.");
        }
      }
    } catch (error) {
      console.error(
        "Error fetching destination location for navigation:",
        error
      );
    }
  }

  useEffect(() => {
    if (!mapContainerRef.current) return;

    const initializeMap = async () => {
      try {
        const { mapsindoors } = window;

        // Define options for the MapsIndoors Mapbox view
        const mapViewOptions = {
          accessToken: (import.meta as any).env?.VITE_MAPBOX_TOKEN || "", // Replace with your token
          element: mapContainerRef.current,
          center: { lng: -97.74204591828197, lat: 30.36022358949809 }, // Change to your venue
          zoom: 17,
          maxZoom: 22,
          mapsIndoorsTransitionLevel: 16,
        };

        // Set the MapsIndoors API key
        mapsindoors.MapsIndoors.setMapsIndoorsApiKey(
          (import.meta as any).env?.VITE_MAPSINDOORS_API_KEY || ""
        ); // Replace with your key

        // Create a new instance of the MapsIndoors Mapbox view
        const mapViewInstance = new mapsindoors.mapView.MapboxV3View(
          mapViewOptions
        );
        mapViewInstanceRef.current = mapViewInstance;

        const mapsIndoorsInstance = new mapsindoors.MapsIndoors({
          mapView: mapViewInstance,
          // Set the venue ID to load the map for a specific venue
          venue: venueId ?? "dfea941bb3694e728df92d3d", // fallback to public venue
        });
        mapsIndoorsInstanceRef.current = mapsIndoorsInstance;

        /** Floor Selector **/

        // Create a new HTML div element to host the floor selector
        const floorSelectorElement = document.createElement("div");

        // Create a new FloorSelector instance, linking it to the HTML element and the main MapsIndoors instance.
        new mapsindoors.FloorSelector(
          floorSelectorElement,
          mapsIndoorsInstance
        );

        // Get the underlying Mapbox map instance
        const mapboxInstance = mapViewInstance.getMap();

        // Add the floor selector HTML element to the Mapbox map using Mapbox's addControl method
        // We wrap the element in an object implementing the IControl interface expected by addControl
        mapboxInstance.addControl(
          {
            onAdd: function () {
              // This function is called when the control is added to the map.
              // It should return the control's DOM element.
              return floorSelectorElement;
            },
            onRemove: function () {
              // This function is called when the control is removed from the map.
              // Clean up any event listeners or resources here.
              floorSelectorElement.parentNode?.removeChild(
                floorSelectorElement
              );
            },
          },
          "top-right"
        );

        // Get the underlying Mapbox map instance
        mapboxInstanceRef.current = mapboxInstance;

        // Handle location clicks
        mapsIndoorsInstance.on("click", (location: Location) => {
          if (location && location.id) {
            mapsIndoorsInstance.goTo(location);
            mapsIndoorsInstance.setFloor(location.properties.floor);
            mapsIndoorsInstance.selectLocation(location);
            setCurrentDetailsLocation(location);
            setCurrentView("details");
          }
        });

        setIsLoading(false);
      } catch (error) {
        console.error("Error setting up map:", error);
        setIsLoading(false);
      }
    };

    if (window.mapsindoors && window.mapboxgl) {
      initializeMap();
    }

    return () => {
      if (mapsIndoorsInstanceRef.current) {
        mapsIndoorsInstanceRef.current.deselectLocation();
      }
    };

    // Cleanup
    // return () => {
    //   //   if (directionsRenderer) {
    //   //     directionsRenderer.setRoute(null);
    //   //   }
    //   if (mapsIndoorsInstanceRef.current) {
    //     mapsIndoorsInstanceRef.current = null;
    //   }
    //   if (mapViewInstanceRef.current) {
    //     mapViewInstanceRef.current = null;
    //   }
    // };
  }, [venueId]);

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
            // {
            //   id: "error",
            //   properties: { name: "Error performing search.", floor: 0 },
            //   geometry: {
            //     type: "points",
            //     coordinates: [0, 0],
            //   },
            // },
          ]);
        } else {
          setSearchResults(locations);
          mapsIndoorsInstance.highlight(
            locations.map((location: Location) => location.id)
          );
        }
        setShowSearchResults(true);
      } catch (error) {
        console.error("Error fetching locations:", error);
        setSearchResults([
          //   {
          //     id: "error",
          //     properties: { name: "Error performing search.", floor: 0 },
          //     geometry: {
          //       type: "",
          //       coordinates: [0, 0],
          //     },
          //   },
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
            // { id: "no-results", properties: { name: "No results found" } },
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

  // Navigate if origin and destination IDs are provided in URL
  useEffect(() => {
    if (originLocationId && destinationLocationId) {
      NavigateFromUrlParams(originLocationId, destinationLocationId);
    } else if (destinationLocationId) {
      NavigateFromUCurrentLocation(destinationLocationId);
    }
  }, [originLocationId, destinationLocationId]);

  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh" }}>
      {/* Loading indicator */}
      {isLoading && (
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 1000,
            background: "white",
            padding: "24px",
            borderRadius: "8px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          }}
        >
          <div style={{ textAlign: "center" }}>
            <div
              style={{
                marginBottom: "12px",
                fontSize: "16px",
                fontWeight: "500",
              }}
            >
              Initializing map...
            </div>
            <div
              style={{
                width: "40px",
                height: "40px",
                border: "4px solid #f3f3f3",
                borderTop: "4px solid #007bff",
                borderRadius: "50%",
                animation: "spin 1s linear infinite",
                margin: "0 auto",
              }}
            />
          </div>
        </div>
      )}

      <div className="absolute top-4 left-4 bg-white p-4 border border-[#ccc] rounded shadow-lg z-1000 w-[300px] max-h-[80%] overflow-y-auto">
        {/* Search UI */}
        {currentView === "search" && (
          <div className="flex flex-col gap-3">
            <input
              type="text"
              className="p-2 border border-[#ccc] rounded-sm"
              placeholder="Search for a location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {showSearchResults && (
              <ul className="p-0 m-0 list-none">
                {searchResults.map((location: Location) => (
                  <li
                    key={location.id}
                    onClick={() => handleLocationClick(location)}
                    className="py-2 cursor-pointer border-b border-[#eee] last:border-none hover:bg-[#f9f9f9]"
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
            <h3 className="mt-0 mb-2 text-lg border-b border-[#eee] pb-1">
              {currentDetailsLocation.properties.name}
            </h3>
            <p className="mb-4 text-[#555] text-sm">
              {currentDetailsLocation.properties.description ||
                "No description available."}
            </p>

            <div className="flex items-center gap-2">
              <button
                className="p-2 border-none rounded-md text-sm text-white cursor-pointer bg-[#4285f4] hover:bg-[#3367d6] disabled:opacity-50 disabled:cursor-not-allowed mb-1"
                onClick={handleGetDirections}
              >
                Get Directions
              </button>
              <button
                className="p-2 border-none rounded-md text-sm text-[#333] cursor-pointer bg-[#ccc] disabled:opacity-50 disabled:cursor-not-allowed mb-1"
                onClick={handleCloseDetails}
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Directions UI */}
        {currentView === "directions" && (
          <div className="flex flex-col gap-2.5">
            <h3>Directions</h3>
            <div className="flex flex-col gap-1 mb-2">
              <input
                type="text"
                placeholder="Choose origin..."
                value={originQuery}
                onChange={(e) => setOriginQuery(e.target.value)}
                className="p-2 border border-[#ccc] rounded-sm"
              />
              {originResults.length > 0 && (
                <ul className="directions-results-list">
                  {originResults.map((location: Location) => (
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
              className="p-2 border-none rounded-md text-sm text-white cursor-pointer bg-[#4285f4] hover:bg-[#3367d6] disabled:opacity-50 disabled:cursor-not-allowed mb-1"
              onClick={handleShowRoute}
            >
              Show Route
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <span className="col-span-2 p-2 text-center text-sm text-[#555]">
                {stepInfo}
              </span>
              <button
                className="p-2 border-none rounded-md text-sm text-[#333] cursor-pointer bg-[#ccc] disabled:opacity-50 disabled:cursor-not-allowed mb-1"
                onClick={handlePreviousStep}
                disabled={isPrevDisabled()}
              >
                Previous
              </button>
              <button
                className="p-2 border-none rounded-md text-sm text-[#333] cursor-pointer bg-[#ccc] disabled:opacity-50 disabled:cursor-not-allowed mb-1"
                onClick={handleNextStep}
                disabled={isNextDisabled()}
              >
                Next
              </button>
            </div>
            <button
              className="p-2 border-none rounded-md text-sm text-[#333] cursor-pointer bg-[#ccc] disabled:opacity-50 disabled:cursor-not-allowed mb-1"
              onClick={handleCloseDirections}
            >
              Close Directions
            </button>
          </div>
        )}
      </div>

      {/* Map container */}
      <div ref={mapContainerRef} className="w-screen h-screen" />

      {/* CSS for loading spinner */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default MapsIndoors;
