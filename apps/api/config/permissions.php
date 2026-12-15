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
    ],

    // key => [name, description, permissions]
    'roles' => [
        'super-admin' => ['Super admin', 'Everything, in every branch', ['*']],
        'branch-manager' => ['Branch manager', 'Runs one branch: its listings, leads and staff', [
            'listings.view', 'listings.moderate', 'crm.view', 'crm.manage', 'branches.view', 'staff.view', 'audit.view',
        ]],
        'sales-agent' => ['Sales agent', 'Works the leads given to them', ['listings.view', 'crm.view', 'crm.manage']],
        'accountant' => ['Accountant', 'Finance work (accounting arrives in a later phase)', ['listings.view']],
        'hr' => ['HR', 'Staff records (HR module arrives in a later phase)', ['branches.view', 'staff.view']],
        'support' => ['Support', 'Answers customers and checks reported listings', ['listings.view', 'crm.view']],
    ],
];
