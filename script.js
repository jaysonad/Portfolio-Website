document.addEventListener('DOMContentLoaded', () => {

  // --- Background Particle Canvas Animation ---
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  const particles = Array.from({ length: 45 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    radius: Math.random() * 1.5 + 0.5,
    vx: (Math.random() - 0.5) * 0.4,
    vy: (Math.random() - 0.5) * 0.4
  }));

  function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(0, 242, 254, 0.4)';

    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    });

    requestAnimationFrame(animateParticles);
  }
  animateParticles();

  // --- Terminal Component Command Execution ---
  const termInput = document.getElementById('term-input');
  const termBody = document.getElementById('terminal-body');

  const commands = {
    help: "Available commands: <span class='term-success'>about, skills, projects, clear</span>",
    about: "Student at Durham College (2025) & Ontario Tech University (2027) in Networking & IT Security.",
    skills: "Network Sec, ARP/DHCP Snooping, Cisco VPNs, Linux/Windows Systems, Python, VMware/Hyper-V, AWS.",
    projects: "1. TextToSpeech App | 2. Dynamic Web Platform | 3. Precision Calculator"
  };

  if (termInput) {
    termInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const inputVal = termInput.value.trim().toLowerCase();
        
        // Print typed line
        const userLine = document.createElement('p');
        userLine.className = 'term-line';
        userLine.innerHTML = `<span class="term-prompt">user@jayson-ad:~$</span> ${inputVal}`;
        termBody.appendChild(userLine);

        if (inputVal === 'clear') {
          termBody.innerHTML = '';
        } else if (commands[inputVal]) {
          const outLine = document.createElement('p');
          outLine.className = 'term-out';
          outLine.innerHTML = commands[inputVal];
          termBody.appendChild(outLine);
        } else if (inputVal !== '') {
          const errLine = document.createElement('p');
          errLine.className = 'term-out';
          errLine.style.color = '#ff5f56';
          errLine.innerHTML = `Command not found: '${inputVal}'. Type 'help' for options.`;
          termBody.appendChild(errLine);
        }

        termInput.value = '';
        termBody.scrollTop = termBody.scrollHeight;
      }
    });
  }

  // --- Contact Form Submission Toast ---
  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      alert('Thanks for reaching out! Your message has been sent successfully.');
      contactForm.reset();
    });
  }

});