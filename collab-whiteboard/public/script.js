const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const socket = io();

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
  ctx.scale(dpr, dpr);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

let drawing = false;
let color = document.getElementById('colorPicker').value;
let size = document.getElementById('brushSize').value;
let eraseMode = false;
let lastPoint = null;

let history = [];
let redoStack = [];

document.getElementById('colorPicker').oninput = e => color = e.target.value;
document.getElementById('brushSize').oninput = e => size = e.target.value;
document.getElementById('erase').onclick = () => eraseMode = !eraseMode;

document.getElementById('undo').onclick = () => {
  if (history.length > 0) {
    redoStack.push(history.pop());
    redrawCanvas();
    socket.emit('syncHistory', history);
  }
};

document.getElementById('redo').onclick = () => {
  if (redoStack.length > 0) {
    history.push(redoStack.pop());
    redrawCanvas();
    socket.emit('syncHistory', history);
  }
};

document.getElementById('clear').onclick = () => {
  history = [];
  redoStack = [];
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  socket.emit('clear');
};

function throttle(fn, limit) {
  let lastCall = 0;
  return function (...args) {
    const now = Date.now();
    if (now - lastCall >= limit) {
      lastCall = now;
      fn(...args);
    }
  };
}

const throttledEmit = throttle(data => socket.emit('draw', data), 10);

canvas.onmousedown = e => {
  drawing = true;
  lastPoint = { x: e.clientX, y: e.clientY };
};

canvas.onmouseup = () => {
  drawing = false;
  lastPoint = null;
};

canvas.onmousemove = e => {
  if (!drawing) return;
  const x = e.clientX;
  const y = e.clientY;
  const drawData = {
    x,
    y,
    color: eraseMode ? '#FFFFFF' : color,
    size: size,
    lastX: lastPoint.x,
    lastY: lastPoint.y
  };
  drawOnCanvas(drawData);
  history.push(drawData);
  throttledEmit(drawData);
  lastPoint = { x, y };
};

canvas.addEventListener('touchstart', e => {
  drawing = true;
  const touch = e.touches[0];
  lastPoint = { x: touch.clientX, y: touch.clientY };
});

canvas.addEventListener('touchend', () => {
  drawing = false;
  lastPoint = null;
});

canvas.addEventListener('touchmove', e => {
  if (!drawing) return;
  e.preventDefault();
  const touch = e.touches[0];
  const x = touch.clientX;
  const y = touch.clientY;
  const drawData = {
    x,
    y,
    color: eraseMode ? '#FFFFFF' : color,
    size: size,
    lastX: lastPoint.x,
    lastY: lastPoint.y
  };
  drawOnCanvas(drawData);
  history.push(drawData);
  throttledEmit(drawData);
  lastPoint = { x, y };
});

function drawOnCanvas({ x, y, lastX, lastY, color, size }) {
  requestAnimationFrame(() => {
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    ctx.lineTo(x, y);
    ctx.stroke();
  });
}

function redrawCanvas() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < history.length; i++) {
    drawOnCanvas(history[i]);
  }
}

socket.on('draw', data => {
  drawOnCanvas(data);
  history.push(data);
});

socket.on('clear', () => {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  history = [];
  redoStack = [];
});

socket.on('userCount', count => {
  document.getElementById('userCount').textContent = `Users online: ${count}`;
});

socket.on('syncHistory', newHistory => {
  history = newHistory;
  redoStack = [];
  redrawCanvas();
});