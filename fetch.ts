const run = async () => {
    const r = await fetch("http://localhost:3000/api/test-crm");
    const t = await r.text();
    console.log(t);
};
run();
