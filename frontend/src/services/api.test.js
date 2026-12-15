import test from 'node:test'
import assert from 'node:assert/strict'
import { api } from './api.js'

test('Axios builds the API URL and parses JSON without contacting a backend', async () => {
  const response = await api.get('/tasks', {
    params: { page: 2 },
    adapter: async config => {
      assert.equal(api.getUri(config), '/api/tasks?page=2')
      assert.equal(config.timeout, 10000)
      return { config, status: 200, headers: {}, data: '[{"id":1}]' }
    },
  })
  assert.deepEqual(response.data, [{ id: 1 }])
})
