const { test, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

const backendDir = path.join(__dirname, "..");
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "straypaws-test-"));
const DATA_DIR = path.join(tmpRoot, "data");
const UPLOAD_DIR = path.join(tmpRoot, "uploads");

process.env.NODE_ENV = "test";
process.env.SESSION_SECRET = "test-session-secret-for-integration-tests";
process.env.DATA_DIR = DATA_DIR;
process.env.UPLOAD_DIR = UPLOAD_DIR;
process.env.ADMIN_EMAIL = "shelter@test.local";
process.env.ADMIN_PASSWORD = "ShelterPass123!";
process.env.SEED_ADMIN = "true";

let server = null;
let baseUrl = "";

class Client {
  constructor(url) {
    this.baseUrl = url;
    this.cookie = "";
  }

  async request(method, urlPath, { body, form, headers = {}, redirect } = {}) {
    const options = { method, headers: { ...headers } };
    if (this.cookie) options.headers.Cookie = this.cookie;
    if (redirect) options.redirect = redirect;

    if (form) {
      options.body = form;
    } else if (body !== undefined) {
      options.headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(body);
    }

    const response = await fetch(this.baseUrl + urlPath, options);

    const setCookies =
      typeof response.headers.getSetCookie === "function"
        ? response.headers.getSetCookie()
        : [];
    for (const rawCookie of setCookies) {
      const pair = rawCookie.split(";")[0];
      if (pair.startsWith("straypaws.sid=")) this.cookie = pair;
    }

    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }
    return { status: response.status, data, headers: response.headers };
  }

  get(urlPath, options) {
    return this.request("GET", urlPath, options);
  }
  post(urlPath, body, options = {}) {
    return this.request("POST", urlPath, { ...options, body });
  }
  put(urlPath, body, options = {}) {
    return this.request("PUT", urlPath, { ...options, body });
  }
  patch(urlPath, body, options = {}) {
    return this.request("PATCH", urlPath, { ...options, body });
  }
  del(urlPath, options) {
    return this.request("DELETE", urlPath, options);
  }
}

/** Splits a redirect Location header into path and decoded query messages. */
function redirectTarget(res) {
  const location = res.headers.get("location") || "";
  const [pathname, query = ""] = location.split("?");
  const params = new URLSearchParams(query);
  return {
    location,
    pathname,
    error: params.get("error"),
    success: params.get("success"),
  };
}

/** POSTs urlencoded HTML form fields without following the redirect. */
function postForm(client, urlPath, fields) {
  return client.post(urlPath, undefined, {
    form: new URLSearchParams(fields),
    redirect: "manual",
  });
}

/** POSTs a multipart HTML form (with optional file) without following redirects. */
function postMultipart(client, urlPath, fields, file) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  if (file) form.append("photo", file.blob, file.name);
  return client.post(urlPath, undefined, { form, redirect: "manual" });
}

function readDataFile(name) {
  const { getStore } = require("../services/db");
  return getStore(name.replace(".json", "")).read();
}

function clearBackendRequireCache() {
  for (const key of Object.keys(require.cache)) {
    if (
      key.startsWith(backendDir) &&
      !key.includes(`${path.sep}node_modules${path.sep}`) &&
      !key.includes(`${path.sep}tests${path.sep}`)
    ) {
      delete require.cache[key];
    }
  }
}

async function startServer() {
  const { createApp } = require("../app");
  const app = await createApp();
  const instance = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const address = instance.address();
  return { server: instance, baseUrl: `http://127.0.0.1:${address.port}` };
}

async function stopServer(instance) {
  if (!instance) return;
  await new Promise((resolve) => instance.close(resolve));
}

after(async () => {
  await stopServer(server);
  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

// Shared test state
const anon = () => new Client(baseUrl);
const state = {};

test("0. server boots, seeds data and exposes security headers", async () => {
  ({ server, baseUrl } = await startServer());

  const res = await anon().get("/api/test");
  assert.equal(res.status, 200);
  assert.equal(res.data.message, "StrayPaws backend is working!");
  assert.equal(res.headers.get("x-content-type-options"), "nosniff");
  assert.ok(res.headers.get("content-security-policy"));
  assert.ok(res.headers.get("x-frame-options"));
  assert.equal(res.headers.get("x-powered-by"), null);

  const animals = await anon().get("/api/animals");
  assert.equal(animals.status, 200);
  assert.equal(animals.data.animals.length, 10);
  assert.deepEqual(
    animals.data.animals.map((a) => a.name).sort(),
    ["Garov", "Kiki", "Kiwi", "Loki", "Medo", "Milo", "Mrvica", "Pahulja", "Rio", "Tomo"]
  );
  for (const animal of animals.data.animals) {
    assert.equal(animal.status, "Available");
    assert.ok("healthInfo" in animal && "breed" in animal);
    assert.equal("vaccinationInfo" in animal, false);
    assert.equal("ageGroup" in animal, false);
    assert.equal("availableForAdoption" in animal, false);
  }

  const unknown = await anon().get("/api/does-not-exist");
  assert.equal(unknown.status, 404);
  assert.ok(unknown.data.message);
});

test("1. animal search and type filter work server-side", async () => {
  const client = anon();
  const byType = await client.get("/api/animals?type=Cat");
  assert.deepEqual(byType.data.animals.map((a) => a.name), ["Tomo", "Mrvica", "Kiki"]);

  const bySearch = await client.get("/api/animals?search=kiki");
  assert.deepEqual(bySearch.data.animals.map((a) => a.name), ["Kiki"]);

  const invalidFilter = await client.get("/api/animals?type=Dragon");
  assert.equal(invalidFilter.status, 400);

  const invalidStatus = await client.get("/api/animals?status=Lost");
  assert.equal(invalidStatus.status, 400);

  const detail = await client.get("/api/animals/1");
  assert.equal(detail.status, 200);
  assert.equal(detail.data.animal.name, "Tomo");

  const missing = await client.get("/api/animals/not-a-real-id");
  assert.equal(missing.status, 404);
});

test("2. registration forces Citizen role (no privilege escalation)", async () => {
  state.alice = new Client(baseUrl);
  const res = await state.alice.post("/api/auth/register", {
    name: "Alice Citizen",
    email: "Alice@Test.local",
    password: "Password123!",
    role: "Shelter",
  });
  assert.equal(res.status, 201);
  assert.equal(res.data.user.role, "Citizen");
  assert.equal(res.data.user.email, "alice@test.local");
  assert.equal(res.data.user.password, undefined);
  state.aliceId = res.data.user.id;

  const duplicate = await state.alice.post("/api/auth/register", {
    name: "Alice Again",
    email: "alice@test.local",
    password: "Password123!",
  });
  assert.equal(duplicate.status, 409);

  const badEmail = await state.alice.post("/api/auth/register", {
    name: "Bad Email",
    email: "not-an-email",
    password: "Password123!",
  });
  assert.equal(badEmail.status, 400);
  assert.ok(badEmail.data.errors.email);

  const weakPassword = await state.alice.post("/api/auth/register", {
    name: "Weak Pass",
    email: "weak@test.local",
    password: "short",
  });
  assert.equal(weakPassword.status, 400);
  assert.ok(weakPassword.data.errors.password);

  const stored = readDataFile("users.json");
  const aliceRecord = stored.find((u) => u.email === "alice@test.local");
  assert.equal(aliceRecord.role, "Citizen");
  assert.ok(aliceRecord.password.startsWith("$2"));
  assert.notEqual(aliceRecord.password, "Password123!");

  // more citizens for later tests
  state.bob = new Client(baseUrl);
  const bobRes = await state.bob.post("/api/auth/register", {
    name: "Bob Citizen",
    email: "bob@test.local",
    password: "Password123!",
  });
  assert.equal(bobRes.status, 201);
  state.bobId = bobRes.data.user.id;

  state.carol = new Client(baseUrl);
  const carolRes = await state.carol.post("/api/auth/register", {
    name: "Carol Candidate",
    email: "carol@test.local",
    password: "Password123!",
  });
  assert.equal(carolRes.status, 201);
  assert.equal(carolRes.data.user.role, "Citizen");
  state.carolId = carolRes.data.user.id;

  state.dana = new Client(baseUrl);
  const danaRes = await state.dana.post("/api/auth/register", {
    name: "Dana Citizen",
    email: "dana@test.local",
    password: "Password123!",
  });
  assert.equal(danaRes.status, 201);
  state.danaId = danaRes.data.user.id;
});

test("3. login, session, me and logout behave correctly", async () => {
  const temp = new Client(baseUrl);
  const wrong = await temp.post("/api/auth/login", {
    email: "alice@test.local",
    password: "WrongPassword!",
  });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.data.message, "Invalid email or password.");

  const good = await temp.post("/api/auth/login", {
    email: "alice@test.local",
    password: "Password123!",
  });
  assert.equal(good.status, 200);
  assert.equal(good.data.user.role, "Citizen");
  assert.equal(good.data.user.password, undefined);

  const me = await temp.get("/api/auth/me");
  assert.equal(me.status, 200);
  assert.equal(me.data.user.id, state.aliceId);

  // log the main alice client in too
  const aliceLogin = await state.alice.post("/api/auth/login", {
    email: "alice@test.local",
    password: "Password123!",
  });
  assert.equal(aliceLogin.status, 200);

  const logout = await temp.post("/api/auth/logout");
  assert.equal(logout.status, 200);
  const afterLogout = await temp.get("/api/auth/me");
  assert.equal(afterLogout.status, 200);
  assert.equal(afterLogout.data.user, null);

  const anonMe = await anon().get("/api/auth/me");
  assert.equal(anonMe.data.user, null);
});

test("4. citizen submits reports; public list is sanitised; persistence verified", async () => {
  const bad = await state.alice.post("/api/reports", { type: "Dog" });
  assert.equal(bad.status, 400);
  assert.ok(bad.data.errors.location && bad.data.errors.description);

  const badType = await state.alice.post("/api/reports", {
    type: "Dragon",
    location: "Somewhere",
    condition: "Stray",
    urgency: "Normal",
    description: "A dragon appeared near the old town.",
  });
  assert.equal(badType.status, 400);
  assert.ok(badType.data.errors.type);

  // "Other" must say which kind of animal it is; Bird/Rabbit are valid types.
  const otherWithoutDetail = await state.alice.post("/api/reports", {
    type: "Other",
    location: "Somewhere",
    condition: "Stray",
    urgency: "Normal",
    description: "A small animal hiding under a bench.",
  });
  assert.equal(otherWithoutDetail.status, 400);
  assert.ok(otherWithoutDetail.data.errors.otherType);

  const otherDetailTooShort = await state.alice.post("/api/reports", {
    type: "Other",
    otherType: "X",
    location: "Somewhere",
    condition: "Stray",
    urgency: "Normal",
    description: "A small animal hiding under a bench.",
  });
  assert.equal(otherDetailTooShort.status, 400);
  assert.ok(otherDetailTooShort.data.errors.otherType);

  // Map pin validation: coordinates must be paired and within valid ranges.
  const badPin = await state.alice.post("/api/reports", {
    type: "Dog",
    location: "",
    lat: 95,
    lng: 18.4,
    condition: "Stray",
    urgency: "Normal",
    description: "Pin outside the valid latitude range should be rejected.",
  });
  assert.equal(badPin.status, 400);
  assert.ok(badPin.data.errors.lat);

  const halfPin = await state.alice.post("/api/reports", {
    type: "Dog",
    lat: 43.8563,
    condition: "Stray",
    urgency: "Normal",
    description: "A pin without longitude should be rejected.",
  });
  assert.equal(halfPin.status, 400);
  assert.ok(halfPin.data.errors.lng);

  const noLocation = await state.alice.post("/api/reports", {
    type: "Dog",
    condition: "Stray",
    urgency: "Normal",
    description: "A report without text or pin should be rejected.",
  });
  assert.equal(noLocation.status, 400);
  assert.match(noLocation.data.errors.location, /enter a location or drop a pin/i);

  // Description rule: required (5+ characters) without a photo, optional with one.
  const noDescriptionOrPhoto = await state.alice.post("/api/reports", {
    type: "Dog",
    location: "Park near the river",
    condition: "Stray",
    urgency: "Normal",
    description: "",
  });
  assert.equal(noDescriptionOrPhoto.status, 400);
  assert.match(noDescriptionOrPhoto.data.errors.description, /add a description.*or attach a photo/i);

  const photoWithoutDescription = await state.alice.post("/api/reports", {
    type: "Dog",
    location: "",
    condition: "Stray",
    urgency: "Normal",
    description: "",
    photo: "https://example.com/stray-dog.jpg",
  });
  assert.equal(photoWithoutDescription.status, 400);
  assert.equal(photoWithoutDescription.data.errors.description, undefined);
  assert.ok(photoWithoutDescription.data.errors.location);

  const unauth = await anon().post("/api/reports", {
    type: "Dog",
    location: "Park",
    condition: "Stray",
    urgency: "Normal",
    description: "A stray dog near the park.",
  });
  assert.equal(unauth.status, 401);

  const res = await state.alice.post("/api/reports", {
    type: "Dog",
    location: "Park near the river",
    condition: "Injured",
    urgency: "High",
    description: "Brown dog limping near the bridge, seems to have a hurt paw.",
  });
  assert.equal(res.status, 201);
  assert.equal(res.data.report.status, "Pending");
  assert.equal(res.data.report.userId, state.aliceId);
  assert.equal(res.data.report.reporterName, "Alice Citizen");
  state.report1Id = res.data.report.id;

  const res2 = await state.alice.post("/api/reports", {
    type: "Cat",
    location: "Old market square",
    lat: 43.8582,
    lng: 18.4165,
    condition: "Sick",
    urgency: "Emergency",
    description: "Small cat coughing and unable to eat for two days.",
  });
  assert.equal(res2.status, 201);
  assert.equal(res2.data.report.lat, 43.8582);
  assert.equal(res2.data.report.lng, 18.4165);
  state.report2Id = res2.data.report.id;

  const stored = readDataFile("reports.json");
  assert.equal(stored.length, 2);
  assert.equal(stored.find((r) => r.id === state.report1Id).status, "Pending");
  const storedWithPin = stored.find((r) => r.id === state.report2Id);
  assert.equal(storedWithPin.lat, 43.8582);
  assert.equal(storedWithPin.lng, 18.4165);
  assert.equal(storedWithPin.location, "Old market square");

  const publicList = await anon().get("/api/reports");
  assert.equal(publicList.status, 200);
  assert.equal(publicList.data.reports.length, 2);
  for (const report of publicList.data.reports) {
    assert.equal(report.userId, undefined);
    assert.equal(report.reporterName, undefined);
    assert.ok(report.status);
  }
  const publicWithPin = publicList.data.reports.find((report) => report.id === state.report2Id);
  assert.equal(publicWithPin.lat, 43.8582);
  assert.equal(publicWithPin.lng, 18.4165);

  const mine = await state.alice.get("/api/reports/mine");
  assert.equal(mine.status, 200);
  assert.equal(mine.data.reports.length, 2);
  assert.equal(mine.data.reports[0].userId, state.aliceId);

  assert.equal((await anon().get("/api/reports/mine")).status, 401);

  const filtered = await anon().get("/api/reports?urgency=Emergency");
  assert.equal(filtered.data.reports.length, 1);
  assert.equal(filtered.data.reports[0].id, state.report2Id);

  const statusByOwner = await state.alice.patch(`/api/reports/${state.report1Id}/status`, {
    status: "In Progress",
  });
  assert.equal(statusByOwner.status, 403);

  // The old duplicate PUT alias has been removed in favour of PATCH.
  const removedAlias = await state.alice.put(`/api/reports/${state.report1Id}/status`, {
    status: "In Progress",
  });
  assert.equal(removedAlias.status, 404);
});

test("5. Shelter admin promotes a user to Volunteer; role rules enforced", async () => {
  state.admin = new Client(baseUrl);
  const login = await state.admin.post("/api/auth/login", {
    email: "shelter@test.local",
    password: "ShelterPass123!",
  });
  assert.equal(login.status, 200);
  assert.equal(login.data.user.role, "Shelter");
  state.adminId = login.data.user.id;

  const users = await state.admin.get("/api/users");
  assert.equal(users.status, 200);
  assert.equal(users.data.users.length, 5);
  for (const user of users.data.users) {
    assert.equal(user.password, undefined);
    assert.ok(Array.isArray([user.reportsCount, user.applicationsCount]));
  }

  const forbidden = await state.alice.get("/api/users");
  assert.equal(forbidden.status, 403);

  const promote = await state.admin.patch(`/api/users/${state.carolId}/role`, {
    role: "Volunteer",
  });
  assert.equal(promote.status, 200);
  assert.equal(promote.data.user.role, "Volunteer");

  const citizenCannotPromote = await state.alice.patch(`/api/users/${state.carolId}/role`, {
    role: "Shelter",
  });
  assert.equal(citizenCannotPromote.status, 403);

  const selfRoleChange = await state.admin.patch(`/api/users/${state.adminId}/role`, {
    role: "Citizen",
  });
  assert.equal(selfRoleChange.status, 400);

  const invalidRole = await state.admin.patch(`/api/users/${state.bobId}/role`, {
    role: "SuperAdmin",
  });
  assert.equal(invalidRole.status, 400);

  const carolLogin = await state.carol.post("/api/auth/login", {
    email: "carol@test.local",
    password: "Password123!",
  });
  assert.equal(carolLogin.status, 200);
  assert.equal(carolLogin.data.user.role, "Volunteer");

  const carolUsers = await state.carol.get("/api/users");
  assert.equal(carolUsers.status, 403);

  const bobLogin = await state.bob.post("/api/auth/login", {
    email: "bob@test.local",
    password: "Password123!",
  });
  assert.equal(bobLogin.status, 200);

  const danaLogin = await state.dana.post("/api/auth/login", {
    email: "dana@test.local",
    password: "Password123!",
  });
  assert.equal(danaLogin.status, 200);
});

test("6. volunteer accepts, rescues or rejects a report; terminal states", async () => {
  const citizenAttempt = await state.alice.patch(`/api/reports/${state.report1Id}/status`, {
    status: "In Progress",
  });
  assert.equal(citizenAttempt.status, 403);

  const anonAttempt = await anon().patch(`/api/reports/${state.report1Id}/status`, {
    status: "In Progress",
  });
  assert.equal(anonAttempt.status, 401);

  const accept = await state.carol.patch(`/api/reports/${state.report1Id}/status`, {
    status: "In Progress",
  });
  assert.equal(accept.status, 200);
  assert.equal(accept.data.report.status, "In Progress");
  assert.equal(accept.data.report.acceptedByName, "Carol Candidate");
  assert.ok(accept.data.report.acceptedAt);

  // Pending -> Rescued directly is not a valid transition
  const skip = await state.carol.patch(`/api/reports/${state.report2Id}/status`, {
    status: "Rescued",
  });
  assert.equal(skip.status, 400);

  const rescue = await state.carol.patch(`/api/reports/${state.report1Id}/status`, {
    status: "Rescued",
    resolutionNote: "Rescued and taken to the vet clinic.",
  });
  assert.equal(rescue.status, 200);
  assert.equal(rescue.data.report.status, "Rescued");
  assert.equal(rescue.data.report.resolutionNote, "Rescued and taken to the vet clinic.");
  assert.equal(rescue.data.report.resolvedByName, "Carol Candidate");
  assert.ok(rescue.data.report.resolvedAt);

  // Rescued is terminal
  const reopen = await state.carol.patch(`/api/reports/${state.report1Id}/status`, {
    status: "In Progress",
  });
  assert.equal(reopen.status, 400);

  // Same status is rejected
  const pendingReport = await state.alice.post("/api/reports", {
    type: "Dog",
    location: "Bridge underpass",
    condition: "Stray",
    urgency: "Normal",
    description: "A friendly stray dog resting near the underpass.",
  });
  assert.equal(pendingReport.status, 201);
  const sameStatus = await state.carol.patch(`/api/reports/${pendingReport.data.report.id}/status`, {
    status: "Pending",
  });
  assert.equal(sameStatus.status, 400);

  // Rejected is terminal as well
  const reject = await state.carol.patch(`/api/reports/${state.report2Id}/status`, {
    status: "Rejected",
    resolutionNote: "Duplicate report.",
  });
  assert.equal(reject.status, 200);
  assert.equal(reject.data.report.status, "Rejected");

  const reopenRejected = await state.carol.patch(`/api/reports/${state.report2Id}/status`, {
    status: "In Progress",
  });
  assert.equal(reopenRejected.status, 400);

  // Newly submitted report stays Pending for later dashboard counts
  state.report3Id = pendingReport.data.report.id;

  const invalidStatus = await state.carol.patch(`/api/reports/${state.report2Id}/status`, {
    status: "Flying",
  });
  assert.equal(invalidStatus.status, 400);

  const stored = readDataFile("reports.json");
  const saved = stored.find((r) => r.id === state.report1Id);
  assert.equal(saved.status, "Rescued");
  assert.equal(saved.resolutionNote, "Rescued and taken to the vet clinic.");
  assert.equal(saved.history, undefined);

  // Staff view exposes reporter, public view does not
  const staffList = await state.carol.get("/api/reports");
  assert.equal(staffList.data.reports[0].reporterName, "Alice Citizen");
  const publicList = await anon().get("/api/reports");
  assert.equal(publicList.data.reports[0].reporterName, undefined);
});

test("7. Shelter admin manages animal listings; volunteers/citizens cannot", async () => {
  const animalPayload = {
    name: "Rocky",
    type: "Dog",
    breed: "Beagle",
    age: "4 years",
    gender: "Male",
    size: "Medium",
    location: "Shelter Annex",
    description: "A calm beagle who loves sniffing around the garden.",
    healthInfo: "Healthy, no known issues.",
    image: "",
    status: "Available",
  };

  assert.equal((await state.alice.post("/api/animals", animalPayload)).status, 403);
  assert.equal((await state.carol.post("/api/animals", animalPayload)).status, 403);
  assert.equal((await anon().post("/api/animals", animalPayload)).status, 401);

  const invalid = await state.admin.post("/api/animals", {
    name: "",
    type: "Dragon",
    age: "",
    gender: "Unknown",
    size: "Huge",
    location: "X",
    description: "no",
  });
  assert.equal(invalid.status, 400);
  assert.ok(invalid.data.errors.name && invalid.data.errors.type && invalid.data.errors.size);

  const created = await state.admin.post("/api/animals", animalPayload);
  assert.equal(created.status, 201);
  assert.equal(created.data.animal.name, "Rocky");
  assert.equal(created.data.animal.status, "Available");
  state.rockyId = created.data.animal.id;

  assert.equal(
    (await state.alice.patch(`/api/animals/${state.rockyId}`, { status: "Adopted" })).status,
    403
  );

  const adopted = await state.admin.patch(`/api/animals/${state.rockyId}`, {
    status: "Adopted",
  });
  assert.equal(adopted.status, 200);
  assert.equal(adopted.data.animal.status, "Adopted");
  assert.equal(adopted.data.animal.breed, "Beagle");

  const staffStatusFilter = await state.admin.get(
    "/api/animals?status=" + encodeURIComponent("Adopted")
  );
  assert.deepEqual(staffStatusFilter.data.animals.map((a) => a.name), ["Rocky"]);

  const backToAvailable = await state.admin.patch(`/api/animals/${state.rockyId}`, {
    status: "Available",
  });
  assert.equal(backToAvailable.status, 200);

  const legacyStatus = await state.admin.patch(`/api/animals/${state.rockyId}`, {
    status: "Pending Adoption",
  });
  assert.equal(legacyStatus.status, 400);

  const noChanges = await state.admin.patch(`/api/animals/${state.rockyId}`, {});
  assert.equal(noChanges.status, 400);

  const search = await anon().get("/api/animals?search=beagle");
  assert.deepEqual(search.data.animals.map((a) => a.name), ["Rocky"]);

  // Archive (soft delete)
  const archived = await state.admin.del(`/api/animals/${state.rockyId}`);
  assert.equal(archived.status, 200);
  assert.equal(archived.data.animal.archived, true);

  const publicList = await anon().get("/api/animals");
  assert.equal(publicList.data.animals.length, 10);
  assert.equal(publicList.data.animals.some((a) => a.id === state.rockyId), false);
  assert.equal((await anon().get(`/api/animals/${state.rockyId}`)).status, 404);

  const adminList = await state.admin.get("/api/animals?includeArchived=true");
  assert.equal(adminList.data.animals.length, 11);
  assert.equal(adminList.data.animals.find((a) => a.id === state.rockyId).archived, true);

  const publicInclude = await anon().get("/api/animals?includeArchived=true");
  assert.equal(publicInclude.data.animals.length, 10);

  const restored = await state.admin.post(`/api/animals/${state.rockyId}/restore`);
  assert.equal(restored.status, 200);
  assert.equal(restored.data.animal.archived, false);
  assert.equal((await anon().get("/api/animals")).data.animals.length, 11);

  const stored = readDataFile("animals.json");
  assert.ok(stored.some((a) => a.id === state.rockyId && a.name === "Rocky"));
});

test("8. adoption application submission, duplicate prevention and access control", async () => {
  const missingPhone = await state.alice.post("/api/applications", {
    animalId: state.rockyId,
    type: "Adoption",
    reason: "I have a big garden and love long walks with dogs.",
  });
  assert.equal(missingPhone.status, 400);
  assert.ok(missingPhone.data.errors.phone);

  const shortReason = await state.alice.post("/api/applications", {
    animalId: state.rockyId,
    type: "Adoption",
    phone: "+387 61 123 456",
    reason: "pls",
  });
  assert.equal(shortReason.status, 400);
  assert.ok(shortReason.data.errors.reason);

  const invalidType = await state.alice.post("/api/applications", {
    animalId: state.rockyId,
    type: "Purchase",
    phone: "+387 61 123 456",
    reason: "I have a big garden and love long walks with dogs.",
  });
  assert.equal(invalidType.status, 400);

  const unauth = await anon().post("/api/applications", {
    animalId: state.rockyId,
    type: "Adoption",
    phone: "+387 61 123 456",
    reason: "I have a big garden and love long walks with dogs.",
  });
  assert.equal(unauth.status, 401);

  const missingAnimal = await state.alice.post("/api/applications", {
    animalId: "does-not-exist",
    type: "Adoption",
    phone: "+387 61 123 456",
    reason: "I have a big garden and love long walks with dogs.",
  });
  assert.equal(missingAnimal.status, 404);

  const res = await state.alice.post("/api/applications", {
    animalId: state.rockyId,
    type: "Adoption",
    name: "Alice Citizen",
    email: "alice@test.local",
    phone: "+387 61 123 456",
    reason: "I have a big garden and love long walks with dogs.",
  });
  assert.equal(res.status, 201);
  assert.equal(res.data.application.status, "Pending");
  assert.equal(res.data.application.userId, state.aliceId);
  assert.equal(res.data.application.animalId, state.rockyId);
  assert.equal(res.data.application.animalName, "Rocky");
  assert.equal(res.data.application.phone, "+387 61 123 456");
  assert.ok(res.data.application.createdAt);
  assert.equal("statusHistory" in res.data.application, false);
  assert.equal("internalNotes" in res.data.application, false);
  assert.equal(res.data.application.animal.status, "Available");
  state.aliceAppId = res.data.application.id;

  const duplicate = await state.alice.post("/api/applications", {
    animalId: state.rockyId,
    type: "Fostering",
    phone: "+387 61 123 456",
    reason: "I would also like to foster Rocky for a while.",
  });
  assert.equal(duplicate.status, 409);

  const bobRes = await state.bob.post("/api/applications", {
    animalId: state.rockyId,
    type: "Adoption",
    phone: "+387 62 222 333",
    reason: "I grew up with beagles and would love to adopt Rocky.",
  });
  assert.equal(bobRes.status, 201);
  state.bobAppId = bobRes.data.application.id;

  assert.equal((await state.alice.get("/api/applications")).status, 403);
  assert.equal((await anon().get("/api/applications")).status, 401);

  const volunteerList = await state.carol.get("/api/applications");
  assert.equal(volunteerList.status, 200);
  assert.equal(volunteerList.data.applications.length, 2);
  assert.ok(volunteerList.data.applications[0].animal);

  const aliceMine = await state.alice.get("/api/applications/mine");
  assert.equal(aliceMine.data.applications.length, 1);
  assert.equal(aliceMine.data.applications[0].id, state.aliceAppId);

  const bobMine = await state.bob.get("/api/applications/mine");
  assert.equal(bobMine.data.applications.length, 1);
  assert.equal(bobMine.data.applications[0].id, state.bobAppId);

  // IDOR: bob cannot open alice's application
  assert.equal((await state.bob.get(`/api/applications/${state.aliceAppId}`)).status, 403);
  const aliceOwn = await state.alice.get(`/api/applications/${state.aliceAppId}`);
  assert.equal(aliceOwn.status, 200);
  assert.equal("internalNotes" in aliceOwn.data.application, false);

  const stored = readDataFile("applications.json");
  assert.equal(stored.length, 2);
  assert.equal(stored.find((a) => a.id === state.aliceAppId).status, "Pending");
});

test("9. application review: approve/reject, terminal states, animal status side effects", async () => {
  // citizens cannot change application status
  assert.equal(
    (await state.alice.patch(`/api/applications/${state.aliceAppId}/status`, { status: "Approved" }))
      .status,
    403
  );
  // notes endpoint was removed
  assert.equal(
    (await state.carol.post(`/api/applications/${state.aliceAppId}/notes`, { note: "hi" })).status,
    404
  );

  const approve = await state.carol.patch(`/api/applications/${state.aliceAppId}/status`, {
    status: "Approved",
  });
  assert.equal(approve.status, 200);
  assert.equal(approve.data.application.status, "Approved");

  const rockyAfterApprove = await anon().get(`/api/animals/${state.rockyId}`);
  assert.equal(rockyAfterApprove.data.animal.status, "Adopted");

  // Old workflow statuses are no longer accepted
  assert.equal(
    (await state.carol.patch(`/api/applications/${state.aliceAppId}/status`, { status: "Completed" }))
      .status,
    400
  );

  // Another application for an adopted animal cannot be approved
  const secondApprove = await state.carol.patch(`/api/applications/${state.bobAppId}/status`, {
    status: "Approved",
  });
  assert.equal(secondApprove.status, 409);

  const danaBlocked = await state.dana.post("/api/applications", {
    animalId: state.rockyId,
    type: "Adoption",
    phone: "+387 63 333 444",
    reason: "I would love to give Rocky a forever home too.",
  });
  assert.equal(danaBlocked.status, 409);
  assert.match(danaBlocked.data.message, /already been adopted/i);

  // Approved is terminal
  assert.equal(
    (await state.carol.patch(`/api/applications/${state.aliceAppId}/status`, { status: "Rejected" }))
      .status,
    400
  );

  // Shelter admin changes animal status back to Available -> new applications allowed
  const reopenAnimal = await state.admin.patch(`/api/animals/${state.rockyId}`, {
    status: "Available",
  });
  assert.equal(reopenAnimal.status, 200);

  const danaRes = await state.dana.post("/api/applications", {
    animalId: state.rockyId,
    type: "Adoption",
    phone: "+387 63 333 444",
    reason: "I would love to give Rocky a forever home too.",
  });
  assert.equal(danaRes.status, 201);
  state.danaApp1Id = danaRes.data.application.id;

  // reject, then re-apply (rejected is not an active application)
  const reject = await state.carol.patch(`/api/applications/${state.danaApp1Id}/status`, {
    status: "Rejected",
  });
  assert.equal(reject.status, 200);
  assert.equal((await anon().get(`/api/animals/${state.rockyId}`)).data.animal.status, "Available");

  // Rejected is terminal
  assert.equal(
    (await state.carol.patch(`/api/applications/${state.danaApp1Id}/status`, { status: "Approved" }))
      .status,
    400
  );

  const danaAgain = await state.dana.post("/api/applications", {
    animalId: state.rockyId,
    type: "Adoption",
    phone: "+387 63 333 444",
    reason: "I would love to give Rocky a forever home; happy to do a home visit.",
  });
  assert.equal(danaAgain.status, 201);
  state.danaApp2Id = danaAgain.data.application.id;

  const danaDup = await state.dana.post("/api/applications", {
    animalId: state.rockyId,
    type: "Adoption",
    phone: "+387 63 333 444",
    reason: "Trying to apply twice to the same animal.",
  });
  assert.equal(danaDup.status, 409);

  const danaApprove = await state.carol.patch(`/api/applications/${state.danaApp2Id}/status`, {
    status: "Approved",
  });
  assert.equal(danaApprove.status, 200);
  assert.equal((await anon().get(`/api/animals/${state.rockyId}`)).data.animal.status, "Adopted");

  // Fostering approval -> In Foster Care
  const fosterRes = await state.dana.post("/api/applications", {
    animalId: "2",
    type: "Fostering",
    phone: "+387 63 333 444",
    reason: "I can foster Medo in a quiet apartment for a few months.",
  });
  assert.equal(fosterRes.status, 201);
  state.fosterAppId = fosterRes.data.application.id;

  const fosterApprove = await state.carol.patch(`/api/applications/${state.fosterAppId}/status`, {
    status: "Approved",
  });
  assert.equal(fosterApprove.status, 200);
  assert.equal((await anon().get("/api/animals/2")).data.animal.status, "In Foster Care");

  const applyFosterInCare = await state.bob.post("/api/applications", {
    animalId: "2",
    type: "Adoption",
    phone: "+387 62 222 333",
    reason: "I would like to adopt Medo from the shelter.",
  });
  assert.equal(applyFosterInCare.status, 409);
  assert.match(applyFosterInCare.data.message, /foster care/i);

  // Bob's still-pending application for the (now adopted) Rocky is rejected by staff
  const bobReject = await state.carol.patch(`/api/applications/${state.bobAppId}/status`, {
    status: "Rejected",
  });
  assert.equal(bobReject.status, 200);
  assert.equal(bobReject.data.application.status, "Rejected");

  // Dana opens one more application for Rio and leaves it Pending
  const danaBuddy = await state.dana.post("/api/applications", {
    animalId: "3",
    type: "Adoption",
    phone: "+387 63 333 444",
    reason: "Rio would be a lovely little companion for me.",
  });
  assert.equal(danaBuddy.status, 201);
  state.buddyAppId = danaBuddy.data.application.id;

  // Persistence checks
  const storedApps = readDataFile("applications.json");
  const savedAliceApp = storedApps.find((a) => a.id === state.aliceAppId);
  assert.equal(savedAliceApp.status, "Approved");
  assert.equal(savedAliceApp.internalNotes, undefined);
  assert.equal(savedAliceApp.statusHistory, undefined);
  assert.equal(storedApps.find((a) => a.id === state.danaApp2Id).status, "Approved");
  const storedAnimals = readDataFile("animals.json");
  assert.equal(storedAnimals.find((a) => a.id === state.rockyId).status, "Adopted");
  assert.equal(storedAnimals.find((a) => a.id === "2").status, "In Foster Care");
});

test("10. profile editing, allowed fields and secure password change", async () => {
  const update = await state.alice.patch("/api/users/me", {
    name: "Alice Updated",
    phone: "+387 33 555 111",
    role: "Shelter",
  });
  assert.equal(update.status, 200);
  assert.equal(update.data.user.name, "Alice Updated");
  assert.equal(update.data.user.phone, "+387 33 555 111");
  assert.equal(update.data.user.role, "Citizen");
  assert.ok(update.data.user.createdAt);
  assert.equal("photo" in update.data.user, false);
  assert.equal("location" in update.data.user, false);

  const me = await state.alice.get("/api/users/me");
  assert.equal(me.data.user.name, "Alice Updated");

  const takenEmail = await state.alice.patch("/api/users/me", { email: "bob@test.local" });
  assert.equal(takenEmail.status, 409);

  const emptyName = await state.alice.patch("/api/users/me", { name: "   " });
  assert.equal(emptyName.status, 400);

  const badPhone = await state.alice.patch("/api/users/me", { phone: "abc" });
  assert.equal(badPhone.status, 400);
  assert.ok(badPhone.data.errors.phone);

  const noChanges = await state.alice.patch("/api/users/me", {});
  assert.equal(noChanges.status, 400);

  assert.equal((await anon().patch("/api/users/me", { name: "Hacker" })).status, 401);

  // Password change
  const wrongCurrent = await state.alice.patch("/api/users/me/password", {
    currentPassword: "NotMyPassword1!",
    newPassword: "NewPassword456!",
  });
  assert.equal(wrongCurrent.status, 400);
  assert.ok(wrongCurrent.data.errors.currentPassword);

  const samePassword = await state.alice.patch("/api/users/me/password", {
    currentPassword: "Password123!",
    newPassword: "Password123!",
  });
  assert.equal(samePassword.status, 400);

  const weakNew = await state.alice.patch("/api/users/me/password", {
    currentPassword: "Password123!",
    newPassword: "short",
  });
  assert.equal(weakNew.status, 400);
  assert.ok(weakNew.data.errors.newPassword);

  const changed = await state.alice.patch("/api/users/me/password", {
    currentPassword: "Password123!",
    newPassword: "NewPassword456!",
  });
  assert.equal(changed.status, 200);

  // Session was rotated and remains valid on the same client
  assert.equal((await state.alice.get("/api/auth/me")).data.user.id, state.aliceId);

  const oldLogin = new Client(baseUrl);
  assert.equal(
    (await oldLogin.post("/api/auth/login", { email: "alice@test.local", password: "Password123!" }))
      .status,
    401
  );
  const newLogin = await oldLogin.post("/api/auth/login", {
    email: "alice@test.local",
    password: "NewPassword456!",
  });
  assert.equal(newLogin.status, 200);
  state.alice = oldLogin; // continue with the freshly logged-in client

  const stored = readDataFile("users.json").find((u) => u.id === state.aliceId);
  assert.ok(stored.password.startsWith("$2"));
  assert.equal(await require("bcryptjs").compare("NewPassword456!", stored.password), true);
});

test("11. image uploads through forms are validated by signature and served safely", async () => {
  const pngBase64 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  const pngBuffer = Buffer.from(pngBase64, "base64");
  const editPath = `/admin/animals/${state.rockyId}/edit`;
  const uploadFiles = () => (fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR) : []);

  // Submit the animal edit form as multipart data (fields + optional photo).
  const rocky = (await state.admin.get(`/api/animals/${state.rockyId}`)).data.animal;
  const animalFields = {
    returnTo: editPath,
    name: rocky.name,
    type: rocky.type,
    breed: rocky.breed || "",
    age: rocky.age,
    gender: rocky.gender,
    size: rocky.size,
    location: rocky.location,
    description: rocky.description,
    healthInfo: rocky.healthInfo || "",
    image: rocky.image || "",
    status: rocky.status,
  };
  const pngFile = { blob: new Blob([pngBuffer], { type: "image/png" }), name: "../../evil.png" };

  // Unauthenticated form post: redirected to the login page with an error.
  const anonRes = await postMultipart(anon(), `/api/animals/${state.rockyId}`, animalFields, pngFile);
  assert.equal(anonRes.status, 303);
  const anonTarget = redirectTarget(anonRes);
  assert.equal(anonTarget.pathname, "/login");
  assert.match(anonTarget.error, /logged in/i);
  assert.equal(uploadFiles().length, 0);

  // Fake PNG (wrong magic bytes) is rejected and redirected back to the form.
  const fakeRes = await postMultipart(state.admin, `/api/animals/${state.rockyId}`, animalFields, {
    blob: new Blob(["this is definitely not an image file"], { type: "image/png" }),
    name: "fake.png",
  });
  assert.equal(fakeRes.status, 303);
  const fakeTarget = redirectTarget(fakeRes);
  assert.equal(fakeTarget.pathname, editPath);
  assert.match(fakeTarget.error, /only valid jpeg, png or webp/i);
  assert.equal(uploadFiles().length, 0);

  // Disallowed MIME type is rejected before the controller runs.
  const textRes = await postMultipart(state.admin, `/api/animals/${state.rockyId}`, animalFields, {
    blob: new Blob(["hello"], { type: "text/plain" }),
    name: "note.txt",
  });
  assert.equal(textRes.status, 303);
  const textTarget = redirectTarget(textRes);
  assert.equal(textTarget.pathname, editPath);
  assert.match(textTarget.error, /only image files are allowed/i);
  assert.equal(uploadFiles().length, 0);

  // Valid PNG: saved with a random name, redirect to the list, served safely.
  const validRes = await postMultipart(state.admin, `/api/animals/${state.rockyId}`, animalFields, pngFile);
  assert.equal(validRes.status, 303);
  const validTarget = redirectTarget(validRes);
  assert.equal(validTarget.pathname, "/admin/animals");
  assert.equal(validTarget.success, "Animal updated successfully.");

  const uploadedFiles = uploadFiles();
  assert.equal(uploadedFiles.length, 1);
  assert.match(uploadedFiles[0], /^[0-9a-f-]+\.png$/);
  assert.equal(uploadedFiles[0].includes("evil"), false);

  const updatedAnimal = (await state.admin.get(`/api/animals/${state.rockyId}`)).data.animal;
  assert.equal(updatedAnimal.image, `/uploads/${uploadedFiles[0]}`);
  state.uploadedUrl = updatedAnimal.image;

  const fetched = await fetch(baseUrl + state.uploadedUrl);
  assert.equal(fetched.status, 200);
  assert.equal(fetched.headers.get("content-type"), "image/png");
  assert.equal(fetched.headers.get("x-content-type-options"), "nosniff");
  const bytes = Buffer.from(await fetched.arrayBuffer());
  assert.equal(bytes[0], 0x89);
  assert.equal(bytes[1], 0x50);

  // Oversized upload (> 5 MB) is rejected and no extra file is saved.
  const bigRes = await postMultipart(state.admin, `/api/animals/${state.rockyId}`, animalFields, {
    blob: new Blob([Buffer.alloc(5 * 1024 * 1024 + 64, 1)], { type: "image/png" }),
    name: "big.png",
  });
  assert.equal(bigRes.status, 303);
  const bigTarget = redirectTarget(bigRes);
  assert.equal(bigTarget.pathname, editPath);
  assert.match(bigTarget.error, /too large/i);
  assert.equal(uploadFiles().length, 1);

  // JSON API animal image references must be upload paths or http(s) URLs.
  const badImage = await state.admin.patch(`/api/animals/${state.rockyId}`, {
    image: "javascript:alert(1)",
  });
  assert.equal(badImage.status, 400);
  assert.ok(badImage.data.errors.image);
});

test("12. dashboards return only the simplified statistics per role", async () => {
  assert.equal((await anon().get("/api/dashboard")).status, 401);

  // Reports: report1 Rescued (High), report2 Rejected (Emergency), report3 Pending (Normal)
  // Applications: alice Approved, bob Rejected, danaApp1 Rejected, danaApp2 Approved, foster Approved, buddy Pending
  // Animals: 10 starters, Medo (id 2) In Foster Care, Rocky Adopted
  const alice = await state.alice.get("/api/dashboard");
  assert.equal(alice.status, 200);
  assert.equal(alice.data.role, "Citizen");
  assert.deepEqual(alice.data.stats, {
    totalReports: 3,
    activeReports: 1,
    totalApplications: 1,
    approvedApplications: 1,
  });
  assert.equal(alice.data.recentActivity, undefined);

  const bob = await state.bob.get("/api/dashboard");
  assert.deepEqual(bob.data.stats, {
    totalReports: 0,
    activeReports: 0,
    totalApplications: 1,
    approvedApplications: 0,
  });

  const carol = await state.carol.get("/api/dashboard");
  assert.equal(carol.data.role, "Volunteer");
  assert.deepEqual(carol.data.stats, {
    pendingReports: 1,
    inProgressReports: 0,
    rescuedReports: 1,
    pendingApplications: 1,
  });
  assert.equal(carol.data.recentActivity, undefined);

  const admin = await state.admin.get("/api/dashboard");
  assert.equal(admin.data.role, "Shelter");
  assert.deepEqual(admin.data.stats, {
    totalAnimals: 11,
    availableAnimals: 9,
    activeReports: 1,
    pendingApplications: 1,
    totalUsers: 5,
  });
  assert.equal(admin.data.recentActivity, undefined);
});

test("13. login rate limiting returns 429 after too many attempts", async () => {
  const client = anon();
  let lastStatus = 0;
  let lastData = null;
  for (let i = 0; i < 21; i += 1) {
    const res = await client.post("/api/auth/login", {
      email: "bruteforce@test.local",
      password: "wrong-password",
    });
    lastStatus = res.status;
    lastData = res.data;
  }
  assert.equal(lastStatus, 429);
  assert.match(lastData.message, /too many login attempts/i);
});

test("14. all important data survives a backend restart", async () => {
  await stopServer(server);
  server = null;

  // Simulate a real process restart: drop all cached modules, re-read from disk.
  clearBackendRequireCache();
  const restarted = await startServer();
  server = restarted.server;
  // Clients keep their cookies (sessions are persisted in SQLite)
  const newBaseUrl = restarted.baseUrl;
  baseUrl = newBaseUrl;
  for (const key of ["alice", "bob", "carol", "dana", "admin"]) {
    state[key].baseUrl = newBaseUrl;
  }

  // Session cookie from before the restart is still valid
  const me = await state.alice.get("/api/auth/me");
  assert.equal(me.status, 200);
  assert.equal(me.data.user.id, state.aliceId);
  assert.equal(me.data.user.name, "Alice Updated");

  // Reports, animals, applications and uploads are intact
  const reports = await state.carol.get("/api/reports");
  assert.equal(reports.status, 200);
  const rescued = reports.data.reports.find((r) => r.id === state.report1Id);
  assert.equal(rescued.status, "Rescued");
  assert.equal(rescued.resolutionNote, "Rescued and taken to the vet clinic.");
  const rejected = reports.data.reports.find((r) => r.id === state.report2Id);
  assert.equal(rejected.status, "Rejected");
  const pending = reports.data.reports.find((r) => r.id === state.report3Id);
  assert.equal(pending.status, "Pending");

  const animals = await anon().get("/api/animals");
  assert.equal(animals.data.animals.length, 11);
  const rocky = animals.data.animals.find((a) => a.id === state.rockyId);
  assert.equal(rocky.status, "Adopted");
  assert.equal(rocky.image, state.uploadedUrl);
  assert.equal(animals.data.animals.find((a) => a.id === "2").status, "In Foster Care");

  const aliceApp = await state.alice.get(`/api/applications/${state.aliceAppId}`);
  assert.equal(aliceApp.data.application.status, "Approved");
  assert.equal(aliceApp.data.application.animal.name, "Rocky");

  const volunteerApps = await state.carol.get("/api/applications");
  assert.equal(volunteerApps.data.applications.length, 6);
  const internal = volunteerApps.data.applications.find((a) => a.id === state.aliceAppId);
  assert.ok(internal);
  assert.equal("internalNotes" in internal, false);

  const image = await fetch(newBaseUrl + state.uploadedUrl);
  assert.equal(image.status, 200);

  const dashboard = await state.admin.get("/api/dashboard");
  assert.deepEqual(dashboard.data.stats, {
    totalAnimals: 11,
    availableAnimals: 9,
    activeReports: 1,
    pendingApplications: 1,
    totalUsers: 5,
  });

  // Fresh login works with persisted hashed passwords
  const fresh = new Client(newBaseUrl);
  const login = await fresh.post("/api/auth/login", {
    email: "shelter@test.local",
    password: "ShelterPass123!",
  });
  assert.equal(login.status, 200);
  assert.equal(login.data.user.role, "Shelter");
});

test("15. public stats expose aggregate counts only (no personal data)", async () => {
  const res = await anon().get("/api/stats");
  assert.equal(res.status, 200);
  assert.deepEqual(res.data.stats, {
    animalsRescued: 1,
    activeReports: 1,
    animalsAvailable: 9,
    animalsAdopted: 1,
    animalsInFosterCare: 1,
    communityMembers: 5,
  });
  // Only numbers are returned - no users, emails or report details.
  for (const value of Object.values(res.data.stats)) {
    assert.equal(typeof value, "number");
  }
  assert.equal(res.data.users, undefined);
  assert.equal(res.data.reports, undefined);
});

test("16. removed notifications and activity endpoints are gone", async () => {
  assert.equal((await state.alice.get("/api/notifications")).status, 404);
  assert.equal((await state.alice.get("/api/notifications/unread-count")).status, 404);
  assert.equal(fs.existsSync(path.join(DATA_DIR, "notifications.json")), false);
  assert.equal(fs.existsSync(path.join(DATA_DIR, "activity.json")), false);
});

test("17. classic HTML form submissions redirect (Post/Redirect/Get)", async () => {
  const client = anon();
  const available = (await anon().get("/api/animals")).data.animals.find(
    (animal) => animal.status === "Available"
  );
  assert.ok(available);
  const declinedFile = fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR).length : 0;

  // Registration via HTML form: password confirmation is checked on the server.
  const mismatch = await postForm(client, "/api/auth/register", {
    name: "Form User",
    email: "form@test.local",
    password: "Password123!",
    confirmPassword: "Different123!",
    returnTo: "/register",
  });
  assert.equal(mismatch.status, 303);
  const mismatchTarget = redirectTarget(mismatch);
  assert.equal(mismatchTarget.pathname, "/register");
  assert.equal(mismatchTarget.error, "Passwords do not match.");
  assert.equal(readDataFile("users.json").some((u) => u.email === "form@test.local"), false);

  const registered = await postForm(client, "/api/auth/register", {
    name: "Form User",
    email: "form@test.local",
    password: "Password123!",
    confirmPassword: "Password123!",
    returnTo: "/register",
  });
  assert.equal(registered.status, 303);
  const registeredTarget = redirectTarget(registered);
  assert.equal(registeredTarget.pathname, "/login");
  assert.equal(registeredTarget.success, "Registration successful! You can now log in.");

  const duplicate = await postForm(client, "/api/auth/register", {
    name: "Form User Again",
    email: "form@test.local",
    password: "Password123!",
    confirmPassword: "Password123!",
    returnTo: "/register",
  });
  assert.equal(duplicate.status, 303);
  const duplicateTarget = redirectTarget(duplicate);
  assert.equal(duplicateTarget.pathname, "/register");
  assert.match(duplicateTarget.error, /already registered/i);

  // Login via HTML form.
  const wrongLogin = await postForm(client, "/api/auth/login", {
    email: "form@test.local",
    password: "WrongPassword1!",
    returnTo: "/login",
  });
  assert.equal(wrongLogin.status, 303);
  const wrongLoginTarget = redirectTarget(wrongLogin);
  assert.equal(wrongLoginTarget.pathname, "/login");
  assert.equal(wrongLoginTarget.error, "Invalid email or password.");

  const login = await postForm(client, "/api/auth/login", {
    email: "form@test.local",
    password: "Password123!",
  });
  assert.equal(login.status, 303);
  assert.equal(redirectTarget(login).pathname, "/dashboard");
  const me = await client.get("/api/auth/me");
  assert.equal(me.data.user.email, "form@test.local");
  assert.equal(me.data.user.role, "Citizen");

  // Profile forms (urlencoded POST -> redirect back to /profile).
  const profile = await postForm(client, "/api/users/me", {
    name: "Form User Updated",
    email: "form@test.local",
    phone: "+387 61 123 456",
    returnTo: "/profile",
  });
  assert.equal(profile.status, 303);
  const profileTarget = redirectTarget(profile);
  assert.equal(profileTarget.pathname, "/profile");
  assert.equal(profileTarget.success, "Profile updated successfully.");
  let updated = (await client.get("/api/auth/me")).data.user;
  assert.equal(updated.name, "Form User Updated");
  assert.equal(updated.phone, "+387 61 123 456");

  const invalidProfile = await postForm(client, "/api/users/me", {
    name: "Form User Updated",
    email: "not-an-email",
    phone: "",
    returnTo: "/profile",
  });
  assert.equal(invalidProfile.status, 303);
  const invalidProfileTarget = redirectTarget(invalidProfile);
  assert.equal(invalidProfileTarget.pathname, "/profile");
  assert.equal(invalidProfileTarget.error, "Please enter a valid email address.");
  assert.equal((await client.get("/api/auth/me")).data.user.email, "form@test.local");

  // returnTo only accepts local paths (no open redirect).
  for (const returnTo of ["https://evil.example/phish", "//evil.example/phish"]) {
    const res = await postForm(client, "/api/users/me", {
      name: "Form User Updated",
      email: "not-an-email",
      phone: "",
      returnTo,
    });
    assert.equal(res.status, 303);
    const target = redirectTarget(res);
    assert.equal(target.pathname, "/");
    assert.equal(target.location.includes("evil"), false);
  }

  // Password change form: mismatch is rejected, matching new password succeeds.
  const passwordMismatch = await postForm(client, "/api/users/me/password", {
    currentPassword: "Password123!",
    newPassword: "FormPassword456!",
    confirmPassword: "FormPassword457!",
    returnTo: "/profile",
  });
  assert.equal(passwordMismatch.status, 303);
  assert.equal(redirectTarget(passwordMismatch).error, "Passwords do not match.");

  const passwordChanged = await postForm(client, "/api/users/me/password", {
    currentPassword: "Password123!",
    newPassword: "FormPassword456!",
    confirmPassword: "FormPassword456!",
    returnTo: "/profile",
  });
  assert.equal(passwordChanged.status, 303);
  const passwordTarget = redirectTarget(passwordChanged);
  assert.equal(passwordTarget.pathname, "/profile");
  assert.equal(passwordTarget.success, "Password updated successfully.");
  // Session cookie was rotated by the redirect response; the client stays logged in.
  assert.equal((await client.get("/api/auth/me")).data.user.email, "form@test.local");

  // Adoption application form.
  const applicationFields = {
    animalId: available.id,
    type: "Adoption",
    name: "Form User Updated",
    email: "form@test.local",
    phone: "+387 61 123 456",
    reason: "I have a quiet home and experience caring for rescued dogs.",
    returnTo: `/animal/${available.id}`,
  };
  const tooShort = await postForm(client, "/api/applications", {
    ...applicationFields,
    reason: "too short",
  });
  assert.equal(tooShort.status, 303);
  const tooShortTarget = redirectTarget(tooShort);
  assert.equal(tooShortTarget.pathname, `/animal/${available.id}`);
  assert.match(tooShortTarget.error, /reason must be at least 10 characters/i);

  const application = await postForm(client, "/api/applications", applicationFields);
  assert.equal(application.status, 303);
  const applicationTarget = redirectTarget(application);
  assert.equal(applicationTarget.pathname, "/profile");
  assert.equal(
    applicationTarget.success,
    "Application submitted successfully! You can track its status under My Applications."
  );
  const submitted = (await client.get("/api/applications/mine")).data.applications.find(
    (app) => app.animalId === available.id
  );
  assert.ok(submitted);
  assert.equal(submitted.status, "Pending");
  assert.equal(submitted.reason, applicationFields.reason);

  const duplicateApplication = await postForm(client, "/api/applications", applicationFields);
  assert.equal(duplicateApplication.status, 303);
  const duplicateApplicationTarget = redirectTarget(duplicateApplication);
  assert.equal(duplicateApplicationTarget.pathname, `/animal/${available.id}`);
  assert.match(duplicateApplicationTarget.error, /already have an active application/i);
  assert.equal(
    fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR).length : 0,
    declinedFile
  );

  // Report form (multipart, like the real page because it has a file input).
  // Pin-only report: no street/address text, only hidden map coordinates.
  const reportFields = {
    returnTo: "/report",
    type: "Dog",
    location: "",
    lat: "43.8563",
    lng: "18.4131",
    condition: "Stray",
    urgency: "High",
    description: "Friendly thin dog near the park gate.",
  };
  const invalidReport = await postMultipart(client, "/api/reports", {
    ...reportFields,
    type: "Dragon",
  });
  assert.equal(invalidReport.status, 303);
  const invalidReportTarget = redirectTarget(invalidReport);
  assert.equal(invalidReportTarget.pathname, "/report");
  assert.match(invalidReportTarget.error, /animal type must be one of/i);

  const report = await postMultipart(client, "/api/reports", reportFields);
  assert.equal(report.status, 303);
  const reportTarget = redirectTarget(report);
  assert.equal(reportTarget.pathname, "/profile");
  assert.equal(
    reportTarget.success,
    "Report submitted successfully! You can follow its progress under My Reports."
  );
  const savedReport = (await client.get("/api/reports/mine")).data.reports.find(
    (item) => item.description === reportFields.description
  );
  assert.ok(savedReport);
  assert.equal(savedReport.status, "Pending");
  assert.equal(savedReport.photo, "");
  assert.equal(savedReport.urgency, "High");
  // Hidden map inputs in the multipart form are parsed as numbers and saved.
  assert.equal(savedReport.location, "");
  assert.equal(savedReport.lat, 43.8563);
  assert.equal(savedReport.lng, 18.4131);

  const noLocationForm = await postMultipart(client, "/api/reports", {
    ...reportFields,
    location: "",
    lat: "",
    lng: "",
  });
  assert.equal(noLocationForm.status, 303);
  const noLocationTarget = redirectTarget(noLocationForm);
  assert.equal(noLocationTarget.pathname, "/report");
  assert.match(noLocationTarget.error, /enter a location or drop a pin/i);

  // New report types: Bird is accepted directly, "Other" requires and saves
  // the written animal type, and the public view shows it without identity.
  const birdForm = await postMultipart(client, "/api/reports", {
    ...reportFields,
    type: "Bird",
    otherType: "Should be ignored",
    description: "Small green bird sitting on the park path.",
  });
  assert.equal(birdForm.status, 303);
  assert.equal(redirectTarget(birdForm).pathname, "/profile");
  const savedBird = (await client.get("/api/reports/mine")).data.reports.find(
    (item) => item.description === "Small green bird sitting on the park path."
  );
  assert.ok(savedBird);
  assert.equal(savedBird.type, "Bird");
  assert.equal(savedBird.otherType, "");

  const otherMissingForm = await postMultipart(client, "/api/reports", {
    ...reportFields,
    type: "Other",
    otherType: "",
    description: "Small shy animal near the park gate.",
  });
  assert.equal(otherMissingForm.status, 303);
  const otherMissingTarget = redirectTarget(otherMissingForm);
  assert.equal(otherMissingTarget.pathname, "/report");
  assert.match(otherMissingTarget.error, /other animal type is required/i);

  const otherForm = await postMultipart(client, "/api/reports", {
    ...reportFields,
    type: "Other",
    otherType: "  Ferret  ",
    description: "Small ferret near the park gate.",
  });
  assert.equal(otherForm.status, 303);
  assert.equal(redirectTarget(otherForm).pathname, "/profile");
  const savedOther = (await client.get("/api/reports/mine")).data.reports.find(
    (item) => item.description === "Small ferret near the park gate."
  );
  assert.ok(savedOther);
  assert.equal(savedOther.type, "Other");
  assert.equal(savedOther.otherType, "Ferret");

  const publicOther = (await anon().get("/api/reports")).data.reports.find(
    (item) => item.id === savedOther.id
  );
  assert.equal(publicOther.otherType, "Ferret");
  assert.equal(publicOther.reporterName, undefined);
  assert.equal(publicOther.userId, undefined);

  // Description is optional when a photo is attached: a photo-only report works.
  const noDescriptionForm = await postMultipart(client, "/api/reports", {
    ...reportFields,
    description: "",
  });
  assert.equal(noDescriptionForm.status, 303);
  const noDescriptionTarget = redirectTarget(noDescriptionForm);
  assert.equal(noDescriptionTarget.pathname, "/report");
  assert.match(noDescriptionTarget.error, /add a description.*or attach a photo/i);

  const reportPng = {
    blob: new Blob(
      [
        Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
          "base64"
        ),
      ],
      { type: "image/png" }
    ),
    name: "stray-dog.png",
  };
  const photoOnlyForm = await postMultipart(
    client,
    "/api/reports",
    {
      ...reportFields,
      description: "",
      location: "Park near the river",
      lat: "",
      lng: "",
    },
    reportPng
  );
  assert.equal(photoOnlyForm.status, 303);
  assert.equal(redirectTarget(photoOnlyForm).pathname, "/profile");
  const savedPhotoOnly = (await client.get("/api/reports/mine")).data.reports.find(
    (item) => item.description === "" && item.photo.startsWith("/uploads/")
  );
  assert.ok(savedPhotoOnly);
  assert.equal(savedPhotoOnly.type, "Dog");
  assert.equal(savedPhotoOnly.photo.startsWith("/uploads/"), true);
  const uploadedReportPhoto = await fetch(baseUrl + savedPhotoOnly.photo);
  assert.equal(uploadedReportPhoto.status, 200);
  assert.equal(uploadedReportPhoto.headers.get("content-type"), "image/png");

  // Unauthenticated form posts are redirected to the login page.
  const anonReport = await postMultipart(anon(), "/api/reports", reportFields);
  assert.equal(anonReport.status, 303);
  const anonReportTarget = redirectTarget(anonReport);
  assert.equal(anonReportTarget.pathname, "/login");
  assert.match(anonReportTarget.error, /logged in/i);
});
