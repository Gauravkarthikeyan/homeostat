import { release } from './_release.js';

export default function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.status(200).end(JSON.stringify(release()));
}
