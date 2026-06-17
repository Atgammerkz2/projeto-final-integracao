import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqplib from 'amqplib';

@Injectable()
export class RabbitMQService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMQService.name);
  private connection: amqplib.ChannelModel | null = null;
  private channel: amqplib.Channel | null = null;
  private connectionPromise: Promise<amqplib.ChannelModel> | null = null;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit(): Promise<void> {
    await this.ensureConnected();
  }

  async onModuleDestroy(): Promise<void> {
    await this.disconnect();
  }

  private async ensureConnected(): Promise<amqplib.ChannelModel> {
    if (this.connectionPromise) {
      return this.connectionPromise;
    }

    const url = this.configService.get<string>(
      'RABBITMQ_URL',
      'amqp://app_user:app_password@localhost:5672/',
    );

    this.connectionPromise = amqplib.connect(url)
      .then(async (conn) => {
        this.connection = conn;
        this.channel = await conn.createChannel();
        this.logger.log('Conexão com RabbitMQ estabelecida');

        conn.on('error', (err: Error) => {
          this.logger.error('Erro na conexão RabbitMQ', err);
        });

        conn.on('close', () => {
          this.logger.warn('Conexão RabbitMQ encerrada');
          this.connectionPromise = null;
          this.connection = null;
          this.channel = null;
        });

        return conn;
      })
      .catch((error) => {
        this.logger.error('Falha ao conectar ao RabbitMQ', error);
        this.connectionPromise = null;
        throw error;
      });

    return this.connectionPromise;
  }

  private async disconnect(): Promise<void> {
    try {
      await this.channel?.close();
      await this.connection?.close();
      this.logger.log('Conexão com RabbitMQ encerrada com sucesso');
    } catch (error) {
      this.logger.error('Erro ao encerrar conexão com RabbitMQ', error);
    }
  }

  async createChannel(): Promise<amqplib.Channel> {
    const conn = await this.ensureConnected();
    return conn.createChannel();
  }

  async publish(queue: string, payload: Record<string, unknown>): Promise<void> {
    if (!this.channel) {
      await this.ensureConnected();
    }
    if (!this.channel) {
      throw new Error('Canal RabbitMQ não está disponível');
    }

    await this.channel.assertQueue(queue, { durable: true });

    const message = JSON.stringify(payload);
    const sent = this.channel.sendToQueue(queue, Buffer.from(message), {
      persistent: true,
      contentType: 'application/json',
    });

    if (sent) {
      this.logger.log(`Mensagem publicada na fila "${queue}": ${message}`);
    } else {
      this.logger.warn(`Fila "${queue}" está com buffer cheio, mensagem pode ter sido perdida`);
    }
  }
}

