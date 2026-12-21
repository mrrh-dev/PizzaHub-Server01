import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import configuration from './config/configuration.js';
import { DatabaseModule } from './database/database.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { MenuModule } from './modules/menu/menu.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { ProfileModule } from './modules/profile/profile.module.js';
import { StripeModule } from './modules/stripe/stripe.module.js';
import { VendorModule } from './modules/vendor/vendor.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    DatabaseModule,
    AuthModule,
    ProfileModule,
    MenuModule,
    OrdersModule,
    StripeModule,
    VendorModule,
    AdminModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
