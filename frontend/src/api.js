
const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

let backendReady = false;
let wakePromise = null;

// Wake up Render and wait until FastAPI responds.
export async function waitForBackend() {
  if (backendReady) return;

  // Prevent multiple simultaneous wake-up checks.
  if (wakePromise) return wakePromise;

  wakePromise = (async () => {
    const startTime = Date.now();
    const timeout = 90000;

    while (Date.now() - startTime < timeout) {
      try {
        const response = await fetch(apiUrl("/health"), {
          method: "GET",
          cache: "no-store",
        });

        if (response.ok) {
          backendReady = true;
          return;
        }
      } catch (error) {
        // Backend may still be starting.
      }

      await new Promise((resolve) => setTimeout(resolve, 5000));
    }

    throw new Error(
      "Thumbly server is taking too long to start. Please try again."
    );
  })();

  try {
    await wakePromise;
  } finally {
    wakePromise = null;
  }
}

export async function authFetch(url, options = {}) {
  const token = localStorage.getItem("thumbly_token");
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  await waitForBackend();

  try {
    return await fetch(apiUrl(url), {
      ...options,
      headers,
    });
  } catch (error) {
    // Retry once after waking Render if the connection failed.
    backendReady = false;
    await waitForBackend();

    return fetch(apiUrl(url), {
      ...options,
      headers,
    });
  }
}

export async function uploadHeadshot(file) {
  const form = new FormData();
  form.append("file", file);

  const res = await authFetch("/api/upload-headshot", {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    throw new Error("Failed to upload headshot");
  }

  return res.json();
}

export async function createjob({
  prompt,
  numThumbnails,
  headshotUrl,
}) {
  const res = await authFetch("/api/jobs", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt,
      num_thumbnails: numThumbnails,
      headshot_url: headshotUrl,
    }),
  });

  if (!res.ok) {
    throw new Error("Failed to create job");
  }

  return res.json();
}

export async function subscribeToJob(
  jobId,
  { onThumbnailReady, onThumbnailFailed, onJobComplete, onError }
) {
  const streamUrl = new URL(
    apiUrl(`/api/jobs/${jobId}/stream`),
    window.location.origin
  );

  const es = new EventSource(streamUrl.toString());

  es.addEventListener("thumbnail_ready", (event) => {
    onThumbnailReady(JSON.parse(event.data));
  });

  es.addEventListener("thumbnail_failed", (event) => {
    onThumbnailFailed(JSON.parse(event.data));
  });

  es.addEventListener("job_completed", (event) => {
    onJobComplete(JSON.parse(event.data));
    es.close();
  });

  es.addEventListener("error", (event) => {
    if (onError) onError(event);
    es.close();
  });

  return es;
}
