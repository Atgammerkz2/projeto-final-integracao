import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddPedidoValorColumn1718730000000 implements MigrationInterface {
  name = 'AddPedidoValorColumn1718730000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn('Pedido', 'valor');

    if (!hasColumn) {
      await queryRunner.addColumn(
        'Pedido',
        new TableColumn({
          name: 'valor',
          type: 'numeric',
          precision: 12,
          scale: 2,
          isNullable: true,
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const hasColumn = await queryRunner.hasColumn('Pedido', 'valor');

    if (hasColumn) {
      await queryRunner.dropColumn('Pedido', 'valor');
    }
  }
}
