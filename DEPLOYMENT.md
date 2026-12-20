# Deploy Orbit on Render

Orbit is configured as one Node web service: it serves the chat page and CSS,
and handles Socket.IO connections on the same origin.

1. Push this project to a GitHub repository you control. Include
   `render.yaml`, `index.html`, `style.css`, `js/`, and `nodeServer/`.
2. In Render, choose **New → Blueprint** and connect that repository.
3. Confirm the `orbit-chat` web service from `render.yaml` and deploy it.
4. Open the public `onrender.com` URL shown on the service page. Use that same
   URL on your phone.

The free web service may spin down after inactivity, so the first connection
after a quiet period can take a little longer. Online users and chat messages
are held in server memory and are not saved when the service restarts.

For local use, run `npm start` from `nodeServer/`, then open
`http://localhost:5000`.
