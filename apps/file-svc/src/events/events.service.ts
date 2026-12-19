import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { KafkaJS } from '@confluentinc/kafka-javascript';
import { randomUUID } from 'node:crypto';

const TOPIC = 'file.events';

export type FileEventType = 'file.uploaded' | 'file.visibility_changed' | 'file.deleted';

@Injectable()
export class EventsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventsService.name);
  private readonly producer: KafkaJS.Producer;

  constructor(config: ConfigService) {
    const kafka = new KafkaJS.Kafka({
      kafkaJS: { clientId: 'file-svc', brokers: config.getOrThrow<string>('KAFKA_BROKERS').split(',') },
    });
    // Idempotent: a retried send can't create a duplicate message.
    this.producer = kafka.producer({ kafkaJS: { idempotent: true } });
  }

  onModuleInit() {
    return this.producer.connect();
  }

  onModuleDestroy() {
    return this.producer.disconnect();
  }

  // Not awaited: the DB change already happened, so a slow or down Kafka must not fail or hang the request.
  publish(type: FileEventType, fileId: string, data: Record<string, unknown>) {
    const event = {
      id: randomUUID(),
      type,
      version: 1,
      occurredAt: new Date().toISOString(),
      source: 'file-svc',
      data: { fileId, ...data },
    };
    this.producer
      .send({ topic: TOPIC, messages: [{ key: fileId, value: JSON.stringify(event) }] })
      .catch((err: unknown) => this.logger.error(`Failed to publish ${type} for ${fileId}`, err));
  }
}