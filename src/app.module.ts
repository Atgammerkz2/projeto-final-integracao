import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { join } from 'path';
import { ClientesModule } from './clientes/clientes.module';
import { PedidosModule } from './pedidos/pedidos.module';
import { ProdutosModule } from './produtos/produtos.module';
import { AddPedidoValorColumn1718730000000 } from './database/migrations/1718730000000-add-pedido-valor-column';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get<string>('DB_HOST', 'localhost'),
        port: configService.get<number>('DB_PORT', 5433),
        username: configService.get<string>('DB_USERNAME', 'app_user'),
        password: configService.get<string>('DB_PASSWORD', 'app_password'),
        database: configService.get<string>('DB_DATABASE', 'app_db'),
        autoLoadEntities: true,
        synchronize: false,
        migrationsRun: true,
        migrations: [AddPedidoValorColumn1718730000000],
        retryAttempts: 3,
        retryDelay: 3000,
      }),
    }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      // Abordagem code-first: o schema SDL é gerado a partir dos decorators
      autoSchemaFile: join(process.cwd(), 'src/schema.gql'),
      sortSchema: true,
      // Habilita Apollo Sandbox em desenvolvimento
      playground: false,
      introspection: true,
    }),
    ClientesModule,
    ProdutosModule,
    PedidosModule,
  ],
})
export class AppModule {}
