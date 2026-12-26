import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { FaExclamationCircle } from "react-icons/fa";
import AuthLayout from "./components/AuthLayout";
import PasswordField from "./components/PasswordField";

axios.defaults.withCredentials = true;

function Login() {
  const [formData, setFormData] = useState({ username: "", password: "" });
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errorMessage) setErrorMessage("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!formData.username.trim() || !formData.password) {
      setErrorMessage("Please enter both username and password.");
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage("");

      const res = await axios.post("http://localhost:5000/login", formData);

      if (res.data.user_id) {
        localStorage.setItem("user_id", res.data.user_id);
        localStorage.setItem("username", formData.username);
        navigate("/home");
      } else {
        setErrorMessage("Invalid credentials!");
      }
    } catch (err) {
      console.error("Login error:", err.response?.data || err.message);
      setErrorMessage(
        err.response?.status === 401
          ? "That username and password don't match. Check them and try again."
          : err.response?.data?.message || "Can't reach the server. Check that it's running and try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Log in"
      lead="Pick up where you left off in your degree."
      footer={<>New here? <Link to="/signup">Create an account</Link></>}
    >
      <form className="auth-form" onSubmit={handleLogin}>
        {errorMessage && (
          <div className="notice error" role="alert">
            <FaExclamationCircle aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="auth-field">
          <label htmlFor="login-username">Username</label>
          <input
            id="login-username"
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
          id="login-password"
          label="Password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          autoComplete="current-password"
        />

        <button type="submit" className="btn btn-primary" disabled={isLoading}>
          {isLoading ? "Logging in…" : "Log in"}
        </button>
      </form>
    </AuthLayout>
  );
}

export default Login;
