async function run() {
  const res = await fetch('http://localhost:3000/api/admin/list', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ adminUsername: "admin", adminPassword: "password", collectionName: "guides" })
  });
  const data = await res.json();
  console.log("Data:", data);
  console.log("Total guides:", data.items?.length);
  data.items?.slice(0, 5).forEach((i: any) => console.log(i.title, i.createdAt));
}
run();
