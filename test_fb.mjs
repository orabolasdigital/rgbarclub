import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import fs from "fs";

const firebaseConfig = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const storage = getStorage(app);

async function test() {
  console.log("Authenticating...");
  try {
     await signInAnonymously(auth);
     console.log("Auth success");
  } catch(e) {
     console.warn("Auth failed", e);
  }
  
  const buf = Buffer.from("hello world");
  const sRef = ref(storage, "test/hello.txt");
  try {
     const up = await uploadBytesResumable(sRef, buf, { contentType: "text/plain" });
     const url = await getDownloadURL(up.ref);
     console.log("Uploaded! URL:", url);
  } catch(e) {
     console.error("Upload failed", e);
  }
  process.exit();
}
test();
