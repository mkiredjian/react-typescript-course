/** Plays an upload. The real version is shown below. */
export function uploadFile(file: File, onProgress: (percent: number) => void) {
  return new Promise<void>((resolve, reject) => {
    let percent = 0;
    const timer = setInterval(() => {
      percent = Math.min(100, percent + 10 + Math.random() * 15);
      onProgress(Math.round(percent));
      if (file.name.includes("error") && percent > 50) {
        clearInterval(timer);
        reject(new Error("The upload was interrupted"));
      } else if (percent === 100) {
        clearInterval(timer);
        resolve();
      }
    }, 200);
  });
}
