import { Test } from '@nestjs/testing';
import { AppController } from './app.controller.js';
import { DataSource } from 'typeorm';

describe('AppController', () => {
  it('reports ok when the database responds', async () => {
    const dataSource = {
      query: vi.fn().mockResolvedValue([{ '?column?': 1 }]),
    };
    const moduleRef = await Test.createTestingModule({
      controllers: [AppController],
      providers: [{ provide: DataSource, useValue: dataSource }],
    }).compile();

    await expect(moduleRef.get(AppController).health()).resolves.toEqual({
      status: 'ok',
      database: 'up',
    });
    expect(dataSource.query).toHaveBeenCalledWith('SELECT 1');
  });
});
