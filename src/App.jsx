import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';

function TemporaryHome() {
  return (
    <div className="container section stack">
      <h1>RentSafe Ghana</h1>
      <p>A verified rental platform prototype. Sample data for a student project.</p>
      <Link to="/browse">Browse listings</Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <header role="banner">
        <div className="container cluster">
          <strong>RentSafe Ghana</strong>
        </div>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<TemporaryHome />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
      <footer role="contentinfo">
        <div className="container">
          <p>A verified rental platform prototype.</p>
        </div>
      </footer>
    </BrowserRouter>
  );
}
