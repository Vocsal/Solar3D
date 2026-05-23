import * as THREE from "three";

export const createAudioSource = (camera: THREE.Camera): THREE.Audio => {
  const listener = new THREE.AudioListener();
  camera.add(listener);
  return new THREE.Audio(listener);
};

export const loadAudio = (sound: THREE.Audio, url: string): Promise<AudioBuffer> => {
  const loader = new THREE.AudioLoader();
  return new Promise((resolve) => {
    loader.load(url, (buffer) => {
      sound.setBuffer(buffer);
      resolve(buffer);
    });
  });
};
