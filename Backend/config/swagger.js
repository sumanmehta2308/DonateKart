const swaggerSpec = {
  openapi: "3.0.0",
  info: {
    title: "Charity Donation Platform API",
    version: "1.0.0",
    description:
      "Complete REST API documentation for the Charity Donation Platform (Auth, Charities, Projects, Razorpay Donations, PDF Receipts, Impact Reports, and Admin Dashboard).",
  },
  servers: [
    {
      url: "http://localhost:5000/api",
      description: "Local Development Server",
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
  },
  tags: [
    { name: "Health", description: "Server health check" },
    {
      name: "Auth",
      description: "Authentication, JWT, and Password management",
    },
    { name: "Users", description: "User profile and donation history" },
    {
      name: "Charities",
      description: "Charity browsing and NGO profile management",
    },
    { name: "Projects", description: "Fundraising campaigns and goals" },
    {
      name: "Donations",
      description: "Razorpay orders, verification, receipts, and refunds",
    },
    {
      name: "Impact Reports",
      description: "Charity impact updates and donor notifications",
    },
    {
      name: "Admin",
      description: "Admin approvals, statistics, and user management",
    },
  ],
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Check API health status",
        responses: {
          200: { description: "API is running" },
        },
      },
    },
    "/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Register a new user (USER, CHARITY, or ADMIN)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["name", "email", "password"],
                properties: {
                  name: { type: "string", example: "Suman Mehta" },
                  email: { type: "string", example: "suman@example.com" },
                  password: { type: "string", example: "Password@123" },
                  role: {
                    type: "string",
                    enum: ["USER", "CHARITY", "ADMIN"],
                    example: "USER",
                  },
                },
              },
            },
          },
        },
        responses: {
          201: {
            description: "Registration successful, verification email sent",
          },
          409: { description: "Email already registered" },
        },
      },
    },
    "/auth/verify-email": {
      get: {
        tags: ["Auth"],
        summary: "Verify user email using token",
        parameters: [
          {
            name: "token",
            in: "query",
            required: true,
            schema: { type: "string" },
          },
        ],
        responses: {
          200: { description: "Email verified successfully" },
          400: { description: "Invalid or expired verification token" },
        },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary:
          "Login and receive Access Token + HTTP-Only Refresh Token cookie",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "password"],
                properties: {
                  email: { type: "string", example: "suman@example.com" },
                  password: { type: "string", example: "Password@123" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Login successful" },
          401: { description: "Invalid credentials" },
        },
      },
    },
    "/auth/refresh-token": {
      post: {
        tags: ["Auth"],
        summary:
          "Generate a new Access Token using HTTP-Only Refresh Token cookie",
        responses: {
          200: { description: "New Access Token issued" },
          401: { description: "Invalid or missing Refresh Token" },
        },
      },
    },
    "/auth/logout": {
      post: {
        tags: ["Auth"],
        summary: "Logout user and revoke Refresh Token",
        responses: {
          200: { description: "Logged out successfully" },
        },
      },
    },
    "/auth/forgot-password": {
      post: {
        tags: ["Auth"],
        summary: "Request password reset email",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email"],
                properties: {
                  email: { type: "string", example: "suman@example.com" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Reset instructions sent if email exists" },
        },
      },
    },
    "/auth/reset-password": {
      post: {
        tags: ["Auth"],
        summary: "Reset password using token",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["token", "newPassword"],
                properties: {
                  token: { type: "string" },
                  newPassword: { type: "string", example: "NewPass@123" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Password reset successful" },
          400: { description: "Invalid or expired token" },
        },
      },
    },
    "/auth/change-password": {
      put: {
        tags: ["Auth"],
        summary: "Change password for logged-in user",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["currentPassword", "newPassword"],
                properties: {
                  currentPassword: { type: "string" },
                  newPassword: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Password changed successfully" },
        },
      },
    },
    "/users/profile": {
      get: {
        tags: ["Users"],
        summary: "Get logged-in user profile",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "User profile fetched" },
        },
      },
      put: {
        tags: ["Users"],
        summary: "Update logged-in user profile and reminder preference",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  name: { type: "string", example: "Suman Mehta" },
                  phone: { type: "string", example: "9876543210" },
                  address: { type: "string", example: "Raipur, Chhattisgarh" },
                  email_reminders_enabled: { type: "boolean", example: true },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Profile updated successfully" },
        },
      },
    },
    "/users/donations": {
      get: {
        tags: ["Users"],
        summary: "Get logged-in user donation history",
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: "status", in: "query", schema: { type: "string" } },
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 10 },
          },
        ],
        responses: {
          200: { description: "Donation history fetched" },
        },
      },
    },
    "/charities": {
      get: {
        tags: ["Charities"],
        summary: "Browse, search, filter, and sort approved charities",
        parameters: [
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "category", in: "query", schema: { type: "string" } },
          { name: "location", in: "query", schema: { type: "string" } },
          {
            name: "sort",
            in: "query",
            schema: { type: "string", example: "newest" },
          },
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 10 },
          },
        ],
        responses: {
          200: { description: "Approved charities list" },
        },
      },
    },
    "/charities/my-profile": {
      get: {
        tags: ["Charities"],
        summary: "Get logged-in charity's own profile (Role: CHARITY)",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Charity profile fetched" },
        },
      },
    },
    "/charities/register": {
      post: {
        tags: ["Charities"],
        summary:
          "Register charity profile with logo and document (Role: CHARITY)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "multipart/form-data": {
              schema: {
                type: "object",
                required: [
                  "organization_name",
                  "mission",
                  "description",
                  "category",
                  "location",
                  "registration_number",
                ],
                properties: {
                  organization_name: { type: "string" },
                  mission: { type: "string" },
                  description: { type: "string" },
                  category: { type: "string" },
                  location: { type: "string" },
                  website: { type: "string" },
                  registration_number: { type: "string" },
                  logo: { type: "string", format: "binary" },
                  document: { type: "string", format: "binary" },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Charity registered and pending approval" },
        },
      },
    },
    "/charities/profile": {
      put: {
        tags: ["Charities"],
        summary: "Update charity profile (Role: CHARITY)",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Charity profile updated" },
        },
      },
    },
    "/charities/{id}": {
      get: {
        tags: ["Charities"],
        summary: "Get public approved charity details with projects",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: { description: "Charity details fetched" },
          404: { description: "Charity not found" },
        },
      },
    },
    "/projects": {
      get: {
        tags: ["Projects"],
        summary: "Browse public projects of approved charities",
        responses: {
          200: { description: "Projects fetched" },
        },
      },
      post: {
        tags: ["Projects"],
        summary: "Create a new fundraising project (Role: CHARITY - Approved)",
        security: [{ bearerAuth: [] }],
        responses: {
          201: { description: "Project created successfully" },
        },
      },
    },
    "/projects/my-projects": {
      get: {
        tags: ["Projects"],
        summary: "Get projects created by logged-in charity (Role: CHARITY)",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Charity projects fetched" },
        },
      },
    },
    "/projects/{id}": {
      put: {
        tags: ["Projects"],
        summary: "Update own project (Role: CHARITY)",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: { description: "Project updated" },
        },
      },
      delete: {
        tags: ["Projects"],
        summary: "Delete own project if no donations received (Role: CHARITY)",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: { description: "Project deleted" },
        },
      },
    },
    "/donations/create-order": {
      post: {
        tags: ["Donations"],
        summary: "Create Razorpay order for donation",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["charity_id", "amount"],
                properties: {
                  charity_id: { type: "integer", example: 1 },
                  project_id: { type: "integer", nullable: true, example: 1 },
                  amount: { type: "number", example: 500 },
                  is_anonymous: { type: "boolean", example: false },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Razorpay order created" },
        },
      },
    },
    "/donations/verify-payment": {
      post: {
        tags: ["Donations"],
        summary:
          "Verify Razorpay HMAC-SHA256 signature and update DB in transaction",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: [
                  "razorpay_order_id",
                  "razorpay_payment_id",
                  "razorpay_signature",
                ],
                properties: {
                  razorpay_order_id: { type: "string" },
                  razorpay_payment_id: { type: "string" },
                  razorpay_signature: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          200: { description: "Payment verified and recorded" },
          400: { description: "Invalid payment signature" },
        },
      },
    },
    "/donations/payment-failed": {
      post: {
        tags: ["Donations"],
        summary: "Mark a pending donation as FAILED",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Donation marked as FAILED" },
        },
      },
    },
    "/donations/{id}/receipt": {
      get: {
        tags: ["Donations"],
        summary: "Stream official PDF receipt for a successful donation",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: { description: "PDF file stream (application/pdf)" },
          403: { description: "Not authorized" },
        },
      },
    },
    "/donations/{id}/refund": {
      post: {
        tags: ["Donations"],
        summary: "Refund a successful donation via Razorpay (Role: ADMIN)",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: { description: "Donation refunded successfully" },
        },
      },
    },
    "/impact-reports": {
      post: {
        tags: ["Impact Reports"],
        summary:
          "Publish an impact report and email unique donors (Role: CHARITY)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["title", "summary", "funds_utilized"],
                properties: {
                  title: {
                    type: "string",
                    example: "500 School Kits Distributed",
                  },
                  summary: {
                    type: "string",
                    example: "Funds were used to buy books and bags.",
                  },
                  funds_utilized: { type: "number", example: 25000 },
                  project_id: { type: "integer", nullable: true },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Impact report published and donors notified" },
        },
      },
    },
    "/impact-reports/charity/{charityId}": {
      get: {
        tags: ["Impact Reports"],
        summary: "Get public impact reports for an approved charity",
        parameters: [
          {
            name: "charityId",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: { description: "Impact reports fetched" },
        },
      },
    },
    "/admin/stats": {
      get: {
        tags: ["Admin"],
        summary: "Get platform-wide statistics (Role: ADMIN)",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Stats fetched" },
        },
      },
    },
    "/admin/charities": {
      get: {
        tags: ["Admin"],
        summary: "Get all charities with status filter (Role: ADMIN)",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Charities list fetched" },
        },
      },
    },
    "/admin/charities/{id}/approve": {
      patch: {
        tags: ["Admin"],
        summary: "Approve a pending charity (Role: ADMIN)",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: { description: "Charity approved" },
        },
      },
    },
    "/admin/charities/{id}/reject": {
      patch: {
        tags: ["Admin"],
        summary: "Reject a charity with reason (Role: ADMIN)",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: { description: "Charity rejected" },
        },
      },
    },
    "/admin/admins/pending": {
      get: {
        tags: ["Admin"],
        summary: "List pending admin approval requests (Role: ADMIN)",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Pending admins fetched" },
        },
      },
    },
    "/admin/users": {
      get: {
        tags: ["Admin"],
        summary: "Get all users (Role: ADMIN)",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Users fetched" },
        },
      },
    },
    "/admin/users/{id}/toggle-status": {
      patch: {
        tags: ["Admin"],
        summary:
          "Block or activate a user and revoke refresh tokens (Role: ADMIN)",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
          },
        ],
        responses: {
          200: { description: "User status toggled" },
        },
      },
    },
    "/admin/donations": {
      get: {
        tags: ["Admin"],
        summary: "Get all platform donations (Role: ADMIN)",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Donations fetched" },
        },
      },
    },
    "/admin/projects": {
      get: {
        tags: ["Admin"],
        summary: "Get all platform projects (Role: ADMIN)",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Projects fetched" },
        },
      },
    },
    "/admin/trigger-reminders": {
      post: {
        tags: ["Admin"],
        summary: "Manually trigger weekly donor reminder emails (Role: ADMIN)",
        security: [{ bearerAuth: [] }],
        responses: {
          200: { description: "Reminders triggered" },
        },
      },
    },
  },
};

export default swaggerSpec;
