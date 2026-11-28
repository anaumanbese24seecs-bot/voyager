import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import About from './pages/About';
import Destinations from './pages/Destinations';
import DestinationDetail from './pages/DestinationDetail';
import Resorts from './pages/Resorts';
import ResortDetail from './pages/ResortDetail';
import ResortSpa from './pages/ResortSpa';
import Spa from './pages/Spa';
import Activities from './pages/Activities';
import ExperienceDetail from './pages/ExperienceDetail';
import Guides from './pages/Guides';
import GuideDetail from './pages/GuideDetail';
import ExploreNearby from './pages/ExploreNearby';
import Contact from './pages/Contact';
import Auth from './pages/Auth';
import Profile from './pages/Profile';
import Trips from './pages/Trips';
import Itinerary from './pages/Itinerary';
import TripDashboard from './pages/TripDashboard';
import Bookings from './pages/Bookings';
import Notifications from './pages/Notifications';
import Admin from './pages/Admin';
import NotFound from './pages/NotFound';
import Legal from './pages/Legal';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/destinations" element={<Destinations />} />
        <Route path="/destinations/:slug" element={<DestinationDetail />} />
        <Route path="/resorts" element={<Resorts />} />
        <Route path="/resorts/:slug" element={<ResortDetail />} />
        <Route path="/resort-spa" element={<ResortSpa />} />
        <Route path="/spa" element={<Spa />} />
        <Route path="/spa/:slug" element={<ExperienceDetail serviceType="spa" />} />
        <Route path="/activities" element={<Activities />} />
        <Route path="/activities/:slug" element={<ExperienceDetail serviceType="activity" />} />
        <Route path="/guides" element={<Guides />} />
        <Route path="/guides/:slug" element={<GuideDetail />} />
        <Route path="/nearby" element={<ExploreNearby />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/login" element={<Auth mode="login" />} />
        <Route path="/register" element={<Auth mode="register" />} />
        <Route path="/privacy" element={<Legal kind="privacy" />} />
        <Route path="/terms" element={<Legal kind="terms" />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/itinerary" element={<Itinerary />} />
          <Route path="/trips" element={<Trips />} />
          <Route path="/trips/:id" element={<TripDashboard />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/profile" element={<Profile />} />
        </Route>

        <Route element={<ProtectedRoute adminOnly />}>
          <Route path="/admin" element={<Admin />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
