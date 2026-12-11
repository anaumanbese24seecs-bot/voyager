import { Link } from 'react-router-dom';
import AuthLayout from '../components/voyages/AuthLayout';
import { useAuth } from '../context/AuthContext';

export default function ForgotPassword() {
  const { isAuthenticated } = useAuth();
  return (
    <AuthLayout
      eyebrow="Account help"
      title="Forgot your password?"
      intro="It happens to the best travellers."
      image="/images/greek-islands.jpg"
      postcardSlug="greek-islands"
    >
      <div className="vx-notice-card" role="note">
        <strong>Email password reset isn’t available yet.</strong>
        <p>
          This version of Voyager can’t send reset links. Contact the Voyager team from the email address on your
          account and we’ll help you regain access.
        </p>
      </div>
      <div className="vx-stack-actions">
        <Link className="vx-btn vx-btn-primary vx-btn-block" to="/contact">
          Contact the Voyager team
        </Link>
        {isAuthenticated ? (
          <Link className="vx-btn vx-btn-outline vx-btn-block" to="/profile">
            Change password in your profile
          </Link>
        ) : (
          <Link className="vx-btn vx-btn-outline vx-btn-block" to="/login">
            Back to sign in
          </Link>
        )}
      </div>
    </AuthLayout>
  );
}
