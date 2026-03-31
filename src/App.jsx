const projects = [
  {
    title: 'Project Name',
    description: 'A short description of what this project does and why it matters.',
    tech: ['React', 'Node.js', 'MongoDB'],
    github: 'https://github.com/yourusername/project',
  },
  {
    title: 'Project Name',
    description: 'A short description of what this project does and why it matters.',
    tech: ['Python', 'Flask', 'PostgreSQL'],
    github: 'https://github.com/yourusername/project',
  },
  {
    title: 'Project Name',
    description: 'A short description of what this project does and why it matters.',
    tech: ['JavaScript', 'Three.js'],
    github: 'https://github.com/yourusername/project',
  },
]

const films = [
  {
    title: 'Film Title',
    role: 'Director / Editor',
    year: '2025',
    link: '#',
  },
  {
    title: 'Film Title',
    role: 'Cinematographer',
    year: '2024',
    link: '#',
  },
  {
    title: 'Film Title',
    role: 'Producer',
    year: '2024',
    link: '#',
  },
]

function App() {
  return (
    <>
      {/* NAV BAR */}
      <nav className="navbar">
        <a href="#hero" className="brand">ethan ambrossi</a>
        <div className="nav-links">
          <a href="#about">about</a>
          <a href="#work">experience</a>
          <a href="#projects">projects</a>
          <a href="#films">films</a>
          <a href="#contact">contact</a>
        </div>
      </nav>

      <main>
        {/* SECTION 1: HERO */}
        <section id="hero" className="hero-section">
          <div className="text">
            <h2>welcome to my portfolio.
              <p>a sneak peek into my life... stay connected:</p>
              <div className="socials">
                <a href="http://www.linkedin.com/in/walter-ambrossi-101877244" target="_blank" rel="noopener noreferrer" className="btn btn-linkedin">
                  <i className="fa-brands fa-linkedin"></i>
                  <span>LinkedIn</span>
                </a>
                <a href="https://github.com/weambrossi" target="_blank" rel="noopener noreferrer" className="btn btn-github">
                  <i className="fa-brands fa-github"></i>
                  <span>GitHub</span>
                </a>
                <a href="#contact" className="btn btn-contact">
                  <i className="fa-solid fa-envelope"></i>
                  <span>Contact</span>
                </a>
              </div>
            </h2>
          </div>
          <div className="headshot">
            <img src="/headshot-main.webp" alt="my headshot (trust)" />
          </div>
        </section>

        {/* SECTION 2: ABOUT */}
        <section id="about" className="about-section">
          <div className="text">
            <h1>about me.</h1>
            <p>here is a little something about me</p>
          </div>
        </section>

        {/* SECTION 3: WORK */}
        <section id="work" className="work-section">
          <div className="text">
            <h1>work.</h1>
            <p>my experiences</p>
          </div>
        </section>

        {/* SECTION 4: PROJECTS */}
        <section id="projects" className="projects-section">
          <div className="text">
            <h1>projects.</h1>
            <p>things i've built</p>
          </div>
          <div className="projects-grid">
            {projects.map((project, index) => (
              <div className="project-card" key={index}>
                <div className="project-card-header">
                  <h3>{project.title}</h3>
                  <a href={project.github} target="_blank" rel="noopener noreferrer">
                    <i className="fa-brands fa-github"></i>
                  </a>
                </div>
                <p>{project.description}</p>
                <div className="tech-tags">
                  {project.tech.map((tag, i) => (
                    <span className="tag" key={i}>{tag}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 5: FILMS */}
        <section id="films" className="films-section">
          <div className="text">
            <h1>films.</h1>
            <p>work on screen</p>
          </div>
          <div className="films-list">
            {films.map((film, index) => (
              <a
                href={film.link}
                className="film-card"
                key={index}
                target="_blank"
                rel="noopener noreferrer"
              >
                <div className="film-info">
                  <h3>{film.title}</h3>
                  <span className="film-role">{film.role}</span>
                </div>
                <span className="film-year">{film.year}</span>
              </a>
            ))}
          </div>
        </section>

        {/* SECTION 6: CONTACT */}
        <section id="contact"></section>
      </main>
    </>
  )
}

export default App
