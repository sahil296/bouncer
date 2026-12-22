// (FR10). Receives 'login-event' from the server and prepends it to the feed.
(function () {
  const socket = io();
  const feed = document.getElementById('feed');

  socket.on('login-event', (e) => {
    const li = document.createElement('li');
    li.className = 'tag-row';
    const when = new Date(e.createdAt).toLocaleTimeString();
    li.textContent = `${when}  ${e.email || '(unknown)'}  ${e.ip}  score ${e.score}  ${e.decision}`;
    li.classList.add(e.decision);
    feed.prepend(li);
    while (feed.children.length > 100) feed.lastChild.remove();

    const counter = document.getElementById(`count-${e.decision}`);
    if (counter) counter.textContent = Number(counter.textContent) + 1;
  });
})();
