import React from 'react';
import { field } from '../components/WorkspaceCommon';

export default function TeamPage({ form, act, table }) {
  return (
    <section>
      {form(
        [field('email', 'email'), field('password', 'password')],
        (d) => act('/organization/staff', 'POST', d),
        'Create staff',
      )}
      {table('organization/users', ['email', 'role'])}
    </section>
  );
}
