
const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

function apiUrl(path) {
  return `${API_BASE}${path}`;
}

export async function authFetch(url, options = {}) {
  const token = localStorage.getItem("thumbly_token");
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  return fetch(apiUrl(url), {
    ...options,
    headers,
  });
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

export async function createjob({ prompt, numThumbnails, headshotUrl }) {
  const res = await authFetch("/api/job", {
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
  const token = localStorage.getItem("thumbly_token");

  // EventSource cannot send custom Authorization headers.
  const streamUrl = new URL(
    apiUrl(`/api/jobs/${jobId}/stream`),
    window.location.origin
  );

  // Pass token only if your backend stream endpoint supports token auth.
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
