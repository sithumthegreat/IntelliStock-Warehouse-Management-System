
import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout from './AuthLayout';

const API_URL = 'http://localhost:8080/api/auth/register';

const roles = [
  {
    id: 'administrator',
    title: 'Administrator',
    description: 'Users, roles and system settings',
    icon: '⚙',
  },
  {
    id: 'warehouse_manager',
    title: 'Warehouse Manager',
    description: 'Forecasting, approvals and procurement',
    icon: '▦',
  },
  {
    id: 'warehouse_staff',
    title: 'Warehouse Staff',
    description: 'Stock levels and goods receiving',
    icon: '▣',
  },
  {
    id: 'requesting_entity',
    title: 'Requesting Entity',
    description: 'Submit and track stock requests',
    icon: '☷',
  },
  {
    id: 'supplier',
    title: 'Supplier',
    description: 'Respond to purchase orders',
    icon: '⇄',
  },
];

const inputClass =
  'w-full rounded-lg border border-[#dce3ed] bg-white px-4 py-3 text-sm text-[#172b4d] outline-none transition placeholder:text-[#a0aaba] focus:border-[#1677ff] focus:ring-2 focus:ring-[#1677ff]/10';

const labelClass =
  'mb-2 block text-sm font-semibold text-[#344563]';

export default function Register() {
  const [selectedRole, setSelectedRole] = useState('warehouse_staff');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    invitationCode: '',
    businessName: '',
    registrationNumber: '',
    taxNumber: '',
  });

  const [documents, setDocuments] = useState({
    registrationCertificate: null,
    taxCertificate: null,
    addressProof: null,
  });

  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [loading, setLoading] = useState(false);

  const updateField = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const updateDocument = (e) => {
    setDocuments((prev) => ({
      ...prev,
      [e.target.name]: e.target.files?.[0] || null,
    }));
  };

  const selectRole = (role) => {
    setSelectedRole(role);
    setMessage('');
    setMessageType('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage('');
    setMessageType('');

    // These workflows are not implemented by the backend yet.
    if (
      selectedRole === 'administrator' ||
      selectedRole === 'supplier'
    ) {
      setMessage(
        selectedRole === 'administrator'
          ? 'Administrator registration is not available yet. An authorized invitation workflow is required.'
          : 'Supplier registration is not available yet. Business document verification must be implemented first.'
      );
      setMessageType('error');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName: form.fullName.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
          role: selectedRole,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || 'Registration failed. Please try again.'
        );
      }

      setMessage(
        data.message || 'Your account has been created successfully.'
      );
      setMessageType('success');

      setForm({
        fullName: '',
        email: '',
        password: '',
        invitationCode: '',
        businessName: '',
        registrationNumber: '',
        taxNumber: '',
      });

    } catch (error) {
      console.error('Registration error:', error);

      setMessage(
        error.message === 'Failed to fetch'
          ? 'Unable to connect to IntelliStock. Please check whether the backend is running.'
          : error.message
      );

      setMessageType('error');

    } finally {
      setLoading(false);
    }
  };

  const isSupplier = selectedRole === 'supplier';
  const isAdministrator = selectedRole === 'administrator';

  return (
    <AuthLayout>
      <div className="mb-5">
        <h1 className="text-[27px] font-extrabold tracking-tight text-[#172b4d]">
          Create your account
        </h1>
        <p className="mt-2 text-sm text-[#718096]">
          Join IntelliStock and get started with your workspace.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* ROLE SELECTION */}
        <section>
          <label className={labelClass}>Select your role</label>

          <div className="grid grid-cols-2 gap-2.5">
            {roles.map((role) => {
              const selected = selectedRole === role.id;

              return (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => selectRole(role.id)}
                  aria-pressed={selected}
                  className={`flex min-h-[76px] items-center gap-3 rounded-xl border p-3 text-left transition ${
                    selected
                      ? 'border-[#1677ff] bg-[#f1f6ff] ring-1 ring-[#1677ff]/20'
                      : 'border-[#e2e8f0] bg-white hover:border-[#9bbfff]'
                  } ${role.id === 'supplier' ? 'col-span-2 mx-auto w-1/2' : ''}`}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#edf4ff] text-lg font-semibold text-[#1677ff]">
                    {role.icon}
                  </span>

                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-[#172b4d]">
                      {role.title}
                    </span>
                    <span className="mt-1 block text-[10px] leading-relaxed text-[#718096]">
                      {role.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* BASIC DETAILS */}
        <section className="space-y-4">
          <div>
            <label className={labelClass} htmlFor="fullName">
              Full name
            </label>
            <input
              id="fullName"
              name="fullName"
              value={form.fullName}
              onChange={updateField}
              className={inputClass}
              placeholder="Enter your full name"
              autoComplete="name"
              required
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="email">
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={updateField}
              className={inputClass}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </div>

          <div>
            <label className={labelClass} htmlFor="password">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={updateField}
              className={inputClass}
              placeholder="Create a strong password"
              autoComplete="new-password"
              minLength={8}
              required
            />
            <p className="mt-1.5 text-xs text-[#8794a6]">
              Use at least 8 characters.
            </p>
          </div>
        </section>

        {/* ADMIN INVITATION */}
        {isAdministrator && (
          <section className="rounded-xl border border-[#dce8fa] bg-[#f5f9ff] p-4">
            <h3 className="text-sm font-bold text-[#172b4d]">
              Administrator invitation
            </h3>
            <p className="mt-1 mb-3 text-xs leading-relaxed text-[#718096]">
              Administrator accounts require authorization from an existing administrator.
            </p>

            <label className={labelClass} htmlFor="invitationCode">
              Invitation code
            </label>
            <input
              id="invitationCode"
              name="invitationCode"
              value={form.invitationCode}
              onChange={updateField}
              className={inputClass}
              placeholder="Enter your invitation code"
            />
          </section>
        )}

        {/* SUPPLIER VERIFICATION UI */}
        {isSupplier && (
          <section className="space-y-4 rounded-xl border border-[#dce8fa] bg-[#f8fbff] p-4">
            <div>
              <h3 className="text-sm font-bold text-[#172b4d]">
                Business verification
              </h3>
              <p className="mt-1 text-xs text-[#718096]">
                Provide your business information and supporting documents.
              </p>
            </div>

            {[
              ['businessName', 'Legal business name'],
              ['registrationNumber', 'Business registration number'],
              ['taxNumber', 'Tax / VAT number'],
            ].map(([name, title]) => (
              <div key={name}>
                <label className={labelClass} htmlFor={name}>
                  {title}
                </label>
                <input
                  id={name}
                  name={name}
                  value={form[name]}
                  onChange={updateField}
                  className={inputClass}
                  placeholder={title}
                />
              </div>
            ))}

            <div className="space-y-3">
              {[
                ['registrationCertificate', 'Business registration certificate'],
                ['taxCertificate', 'Tax / VAT certificate'],
                ['addressProof', 'Proof of business address'],
              ].map(([name, title]) => (
                <div key={name}>
                  <label className={labelClass} htmlFor={name}>
                    {title}
                  </label>
                  <input
                    id={name}
                    name={name}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={updateDocument}
                    className="block w-full rounded-lg border border-[#dce3ed] bg-white p-2 text-xs text-[#64748b] file:mr-3 file:rounded-md file:border-0 file:bg-[#edf4ff] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-[#1677ff]"
                  />
                </div>
              ))}
            </div>

            <p className="text-xs leading-relaxed text-[#718096]">
              Documents will be reviewed by an IntelliStock administrator.
            </p>
          </section>
        )}

        {/* ROLE INFORMATION */}
        {selectedRole === 'warehouse_manager' && (
          <p className="rounded-lg bg-[#f5f9ff] p-3 text-xs leading-relaxed text-[#64748b]">
            Warehouse Manager applications require administrator approval before workspace access.
          </p>
        )}

        {selectedRole === 'warehouse_staff' && (
          <p className="rounded-lg bg-[#f5f9ff] p-3 text-xs leading-relaxed text-[#64748b]">
            You'll need to verify your email address before signing in.
          </p>
        )}

        {selectedRole === 'requesting_entity' && (
          <p className="rounded-lg bg-[#f5f9ff] p-3 text-xs leading-relaxed text-[#64748b]">
            You'll need to verify your email address before accessing your workspace.
          </p>
        )}

        {/* SUBMIT */}
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-[#1677ff] px-5 py-3.5 text-sm font-bold text-white transition hover:bg-[#0865e8] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading
            ? 'Creating account...'
            : isSupplier
              ? 'Submit supplier application'
              : 'Create account'}
        </button>

        {/* RESPONSE MESSAGE */}
        {message && (
          <p
            role="alert"
            className={`rounded-lg border p-3 text-sm leading-relaxed ${
              messageType === 'success'
                ? 'border-green-200 bg-green-50 text-green-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {message}
          </p>
        )}
      </form>

      <p className="mt-5 text-center text-sm text-[#718096]">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-[#1677ff]">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
