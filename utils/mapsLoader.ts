
let googleMapsPromise: Promise<void> | null = null;

export const loadGoogleMaps = (apiKey: string): Promise<void> => {
  if (googleMapsPromise) return googleMapsPromise;

  googleMapsPromise = new Promise((resolve, reject) => {
    if ((window as any).google && (window as any).google.maps) {
      resolve();
      return;
    }

    // 1. Define the global callback that Google Maps will call when loaded
    (window as any).initGoogleMaps = () => {
      resolve();
    };

    // 2. Global handler for Auth Failures (Invalid Key, API Not Enabled)
    (window as any).gm_authFailure = () => {
       console.error("Google Maps Authentication Failure");
       // We cannot reject the promise here effectively because the script might have 'loaded', 
       // but auth failed. We handle this by dispatching a custom event or checking status later.
       // However, for this loader, we will treat it as a rejection if we can caught it in time,
       // but usually this fires async. The App component should listen for this if possible, 
       // or we let the UI break gracefully. 
       // Ideally, we reject the promise:
       googleMapsPromise = null;
       const error = new Error("Google Maps API Key rejected. Please check if 'Maps JavaScript API' is enabled in Google Cloud Console.");
       reject(error);
    };

    const script = document.createElement('script');
    // Use callback=initGoogleMaps and loading=async
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=geometry,places&callback=initGoogleMaps&loading=async`;
    script.async = true;
    script.defer = true;
    
    script.onerror = () => {
        googleMapsPromise = null;
        reject(new Error("Failed to load Google Maps script (Network Error)."));
    };
    
    document.head.appendChild(script);
  });

  return googleMapsPromise;
};
