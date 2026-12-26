import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { FaExclamationCircle, FaCheckCircle } from "react-icons/fa";
import AuthLayout from "./components/AuthLayout";
import PasswordField from "./components/PasswordField";

axios.defaults.withCredentials = true;

function Signup() {
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    confirmPassword: ""
  });
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errorMessage) setErrorMessage("");
    if (successMessage) setSuccessMessage("");
  };

  const handleSignup = async (e) => {
    e.preventDefault();

    if (!formData.username.trim() || !formData.password || !formData.confirmPassword) {
      setErrorMessage("Please fill in all fields.");
      return;
    }

    if (formData.password.length < 4) {
      setErrorMessage("Password must be at least 4 characters long.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setErrorMessage("Passwords do not match. Please verify.");
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage("");
      setSuccessMessage("");

      const res = await axios.post("http://localhost:5000/signup", {
        username: formData.username.trim(),
        password: formData.password
      });

      setSuccessMessage(res.data.message || "Account created successfully! Redirecting to login...");
      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (err) {
      console.error("Signup error:", err.response?.data || err.message);
      setErrorMessage(
        err.response?.data?.message || "Unable to create account. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Create an account"
      lead="Next you'll add your profile and grades to get recommendations."
      footer={<>Already have an account? <Link to="/login">Log in</Link></>}
    >
      <form className="auth-form" onSubmit={handleSignup}>
        {errorMessage && (
          <div className="notice error" role="alert">
            <FaExclamationCircle aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}
        {successMessage && (
          <div className="notice success" role="status">
            <FaCheckCircle aria-hidden="true" />
            <span>{successMessage}</span>
          </div>
        )}

        <div className="auth-field">
          <label htmlFor="signup-username">Username</label>
          <input
            id="signup-username"
            className="field"
            type="text"
            name="username"
            value={formData.username}
            onChange={handleChange}
            autoComplete="username"
            required
          />
        </div>

        <PasswordField
          id="signup-password"
          label="Password"
          hint="At least 4 characters."
          name="password"
          value={formData.password}
          onChange={handleChange}
          autoComplete="new-password"
        />

        <PasswordField
          id="signup-confirm-password"
          label="Confirm password"
          name="confirmPassword"
          value={formData.confirmPassword}
          onChange={handleChange}
          autoComplete="new-password"
        />

        <button type="submit" className="btn btn-primary" disabled={isLoading}>
          {isLoading ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthLayout>
  );
}

export default Signup;
