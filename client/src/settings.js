/**
 * Gets settings
 *
 * @returns {Promise} resolves settings
 */
export function getSettings() {
  return new Promise((resolve, reject) => {
    fetch("/settings")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Settings fetch failed: ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        resolve(data);
      })
      .catch((err) => {
        reject(err);
      });
  });
}
