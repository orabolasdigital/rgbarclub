async function run() {
  try {
    const r = await fetch("http://127.0.0.1:3000/api/debug-crm");
    console.log(await r.text());
  } catch (e) {
    console.log("Error:", e);
  }
}
run();
