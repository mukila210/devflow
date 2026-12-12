const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const User = require('../src/models/User');
const Project = require('../src/models/Project');
const Issue = require('../src/models/Issue');
const Comment = require('../src/models/Comment');

const api = request(app);
const auth = (u) => ({ Authorization: `Bearer ${u.token}` });

let owner, member, outsider, projectId, issueId, secondIssueId;

const register = async (name) => {
  const res = await api
    .post('/api/auth/register')
    .send({ name, email: `${name.toLowerCase()}@test.com`, password: 'secret123' });
  return { token: res.body.token, id: res.body.user.id };
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  // make sure unique indexes exist before the duplicate tests run
  await Promise.all([User.init(), Project.init(), Issue.init(), Comment.init()]);
  owner = await register('Owner');
  member = await register('Member');
  outsider = await register('Outsider');
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

describe('Authentication', () => {
  test('register returns a token and never the password', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ name: 'New', email: 'new@test.com', password: 'secret123' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.password).toBeUndefined();
  });

  test('duplicate email is rejected with 409', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ name: 'Owner', email: 'owner@test.com', password: 'secret123' });
    expect(res.status).toBe(409);
  });

  test('invalid email fails validation with 400', async () => {
    const res = await api
      .post('/api/auth/register')
      .send({ name: 'Bad', email: 'abc', password: 'secret123' });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('email');
  });

  test('wrong password returns 401', async () => {
    const res = await api
      .post('/api/auth/login')
      .send({ email: 'owner@test.com', password: 'wrongpass' });
    expect(res.status).toBe(401);
  });

  test('/me needs a valid token', async () => {
    expect((await api.get('/api/auth/me')).status).toBe(401);
    const res = await api.get('/api/auth/me').set(auth(owner));
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('owner@test.com');
  });
});

describe('Projects and membership', () => {
  test('owner creates a project', async () => {
    const res = await api
      .post('/api/projects')
      .set(auth(owner))
      .send({ name: 'Test Project', key: 'tst' });
    expect(res.status).toBe(201);
    expect(res.body.project.key).toBe('TST');
    projectId = res.body.project._id;
  });

  test('duplicate project key returns 409', async () => {
    const res = await api
      .post('/api/projects')
      .set(auth(owner))
      .send({ name: 'Another', key: 'TST' });
    expect(res.status).toBe(409);
  });

  test('invalid project key returns 400', async () => {
    const res = await api
      .post('/api/projects')
      .set(auth(owner))
      .send({ name: 'Bad Key', key: '1' });
    expect(res.status).toBe(400);
  });

  test('non-member cannot see the project (404)', async () => {
    const res = await api.get(`/api/projects/${projectId}`).set(auth(outsider));
    expect(res.status).toBe(404);
    const list = await api.get('/api/projects').set(auth(outsider));
    expect(list.body.count).toBe(0);
  });

  test('owner can add a member', async () => {
    const res = await api
      .post(`/api/projects/${projectId}/members`)
      .set(auth(owner))
      .send({ email: 'member@test.com' });
    expect(res.status).toBe(200);
    const view = await api.get(`/api/projects/${projectId}`).set(auth(member));
    expect(view.status).toBe(200);
  });

  test('a non-owner member cannot add members (403)', async () => {
    const res = await api
      .post(`/api/projects/${projectId}/members`)
      .set(auth(member))
      .send({ email: 'outsider@test.com' });
    expect(res.status).toBe(403);
  });
});

describe('Issues, workflow, comments and stats', () => {
  const base = () => `/api/projects/${projectId}/issues`;

  test('members create issues with incrementing numbers', async () => {
    const first = await api
      .post(base())
      .set(auth(member))
      .send({ title: 'Fix login bug', type: 'Bug', priority: 'High' });
    expect(first.status).toBe(201);
    expect(first.body.issue.number).toBe(1);
    expect(first.body.issue.status).toBe('Todo');
    issueId = first.body.issue._id;

    const second = await api.post(base()).set(auth(owner)).send({ title: 'Add dashboard' });
    secondIssueId = second.body.issue._id;
    expect(second.body.issue.number).toBe(2);
  });

  test('invalid issue type is rejected with 400', async () => {
    const res = await api.post(base()).set(auth(owner)).send({ title: 'X', type: 'Wrong' });
    expect(res.status).toBe(400);
  });

  test('assignee must be a project member (400)', async () => {
    const res = await api
      .post(base())
      .set(auth(owner))
      .send({ title: 'Assign outsider', assignee: outsider.id });
    expect(res.status).toBe(400);
  });

  test('invalid status jump is blocked, valid move works', async () => {
    const bad = await api
      .patch(`${base()}/${issueId}/status`)
      .set(auth(member))
      .send({ status: 'Done' });
    expect(bad.status).toBe(400);

    const good = await api
      .patch(`${base()}/${issueId}/status`)
      .set(auth(member))
      .send({ status: 'In Progress' });
    expect(good.status).toBe(200);
    expect(good.body.issue.status).toBe('In Progress');
  });

  test('filters by status and searches by title', async () => {
    const byStatus = await api.get(`${base()}?status=In Progress`).set(auth(owner));
    expect(byStatus.body.count).toBe(1);
    const search = await api.get(`${base()}?search=dashboard`).set(auth(owner));
    expect(search.body.count).toBe(1);
    expect(search.body.issues[0].title).toBe('Add dashboard');
  });

  test('comments can be added and listed; empty text is rejected', async () => {
    const add = await api
      .post(`${base()}/${issueId}/comments`)
      .set(auth(member))
      .send({ text: 'Looking into it' });
    expect(add.status).toBe(201);
    const empty = await api
      .post(`${base()}/${issueId}/comments`)
      .set(auth(member))
      .send({ text: '   ' });
    expect(empty.status).toBe(400);
    const list = await api.get(`${base()}/${issueId}/comments`).set(auth(owner));
    expect(list.body.count).toBe(1);
  });

  test('stats count issues per status', async () => {
    const res = await api.get(`/api/projects/${projectId}/stats`).set(auth(owner));
    expect(res.status).toBe(200);
    expect(res.body.byStatus).toEqual({ 'In Progress': 1, Todo: 1 });
  });

  test('outsiders cannot reach issues (404)', async () => {
    const res = await api.get(base()).set(auth(outsider));
    expect(res.status).toBe(404);
  });

  test('a member who is neither reporter nor owner cannot delete an issue (403)', async () => {
    const res = await api.delete(`${base()}/${secondIssueId}`).set(auth(member));
    expect(res.status).toBe(403);
    const still = await api.get(`${base()}/${secondIssueId}`).set(auth(owner));
    expect(still.status).toBe(200);
  });

  test('project owner can delete an issue, and it is gone', async () => {
    const del = await api.delete(`${base()}/${issueId}`).set(auth(owner));
    expect(del.status).toBe(200);
    const get = await api.get(`${base()}/${issueId}`).set(auth(owner));
    expect(get.status).toBe(404);
  });
});