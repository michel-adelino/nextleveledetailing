import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AreaPage } from './pages/AreaPage'
import { Book } from './pages/Book'
import { Checkout } from './pages/Checkout'
import { Club } from './pages/Club'
import { Confirmation } from './pages/Confirmation'
import { Home } from './pages/Home'
import { Reschedule } from './pages/Reschedule'
import { ServicePage } from './pages/ServicePage'
import { SitemapPage } from './pages/SitemapPage'
import { Studio } from './pages/Studio'
import { StoreProvider } from './state/store'

function Missing() {
  return (
    <div className="wrap page-pad narrow">
      <h1>That page is not on the menu.</h1>
      <Link to="/" className="btn btn-gold">
        Back home
      </Link>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="book" element={<Book />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="confirmation/:id" element={<Confirmation />} />
            <Route path="reschedule/:id" element={<Reschedule />} />
            <Route path="club" element={<Club />} />
            <Route path="areas/:slug" element={<AreaPage />} />
            <Route path="services/:slug" element={<ServicePage />} />
            <Route path="studio" element={<Studio />} />
            <Route path="sitemap" element={<SitemapPage />} />
            <Route path="*" element={<Missing />} />
          </Route>
        </Routes>
      </StoreProvider>
    </BrowserRouter>
  )
}
