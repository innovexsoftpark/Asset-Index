<?php

/*
 * Staff permissions and the roles that start with them.
 *
 * Permissions are stored in the database (seeded from this file by
 * RolesAndPermissionsSeeder), so an admin can change what a role may do
 * without a code change. Keys are "area.action".
 *
 * Users whose users.role column is "admin" keep full access, so nothing
 * that works today breaks while staff roles are being set up.
 */
return [
    'permissions' => [
        'listings.view' => ['Listings', 'See all listings, including unpublished ones'],
        'listings.moderate' => ['Listings', 'Approve, reject and remove listings'],
        'crm.view' => ['CRM', 'See leads, enquiries and home loan requests'],
        'crm.manage' => ['CRM', 'Change lead status, owner, follow-up and add activities'],
        'branches.view' => ['Organisation', 'See branches and departments'],
        'branches.manage' => ['Organisation', 'Create and edit branches and departments'],
        'staff.view' => ['Staff', 'See staff accounts and their roles'],
        'staff.manage' => ['Staff', 'Give staff roles, a branch and a department'],
        'roles.manage' => ['Staff', 'Create roles and choose their permissions'],
        'audit.view' => ['Audit', 'Read the audit log'],
        'sms.view' => ['SMS', 'Open the SMS dashboard, contacts and campaigns'],
        'sms.contacts.manage' => ['SMS', 'Add, import, edit and export SMS contacts, groups and consent'],
        'sms.campaigns.create' => ['SMS', 'Write campaigns, send test SMS and submit them for approval'],
        'sms.campaigns.approve' => ['SMS', 'Approve or reject campaigns and start, pause or cancel sending'],
        'sms.send.direct' => ['SMS', 'Send one SMS to one customer (follow-up and sales messages)'],
        'sms.templates.approve' => ['SMS', 'Approve SMS templates and switch automatic SMS on or off'],
        'sms.gateway.manage' => ['SMS', 'Set up SMS providers, sender IDs, rates and balance'],
        'sms.reports.view' => ['SMS', 'See SMS reports, costs and expenses'],
        'sms.all-branches' => ['SMS', 'Work with SMS contacts and campaigns of every branch'],
        'marketing.view' => ['Marketing', 'Open the marketing dashboard (contacts, growth, SMS and email figures)'],
        'contacts.view' => ['Contacts', 'See the shared SMS and email contact list and each contact\'s timeline'],
        'contacts.manage' => ['Contacts', 'Add, import, edit, export and delete contacts and record their consent'],
        'contacts.all-branches' => ['Contacts', 'Work with the contacts of every branch'],
    ],

    // key => [name, description, permissions]
    'roles' => [
        'super-admin' => ['Super admin', 'Everything, in every branch', ['*']],
        'branch-manager' => ['Branch manager', 'Runs one branch: its listings, leads and staff', [
            'listings.view', 'listings.moderate', 'crm.view', 'crm.manage', 'branches.view', 'staff.view', 'audit.view',
            'sms.view', 'sms.contacts.manage', 'sms.campaigns.create', 'sms.campaigns.approve', 'sms.send.direct', 'sms.reports.view',
            'marketing.view', 'contacts.view', 'contacts.manage',
        ]],
        'sales-agent' => ['Sales agent', 'Works the leads given to them', ['listings.view', 'crm.view', 'crm.manage']],
        'accountant' => ['Accountant', 'Finance work (accounting arrives in a later phase)', ['listings.view', 'sms.view', 'sms.reports.view']],
        'hr' => ['HR', 'Staff records (HR module arrives in a later phase)', ['branches.view', 'staff.view']],
        'support' => ['Support', 'Answers customers and checks reported listings', ['listings.view', 'crm.view']],
        'marketing-manager' => ['Marketing manager', 'Runs SMS campaigns: audiences, approvals and reports', [
            'crm.view', 'sms.view', 'sms.contacts.manage', 'sms.campaigns.create', 'sms.campaigns.approve',
            'sms.templates.approve', 'sms.reports.view', 'sms.all-branches',
            'marketing.view', 'contacts.view', 'contacts.manage', 'contacts.all-branches',
        ]],
        'marketing-executive' => ['Marketing executive', 'Writes campaigns and test SMS, then sends them for approval', [
            'sms.view', 'sms.contacts.manage', 'sms.campaigns.create', 'marketing.view', 'contacts.view', 'contacts.manage',
        ]],
        'sales-manager' => ['Sales manager', 'Leads the sales team, its follow-ups and sales SMS', [
            'listings.view', 'crm.view', 'crm.manage', 'sms.view', 'sms.send.direct', 'sms.campaigns.create', 'sms.reports.view',
            'contacts.view',
        ]],
        'sales-executive' => ['Sales executive', 'Works leads and sends SMS to their own customers', [
            'listings.view', 'crm.view', 'crm.manage', 'sms.view', 'sms.send.direct', 'contacts.view',
        ]],
    ],
];
