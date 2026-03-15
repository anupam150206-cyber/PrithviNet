# backend/migrations/versions/001_initial_schema.py
"""initial schema"""
from __future__ import annotations

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision = '001_initial_schema'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute('CREATE EXTENSION IF NOT EXISTS postgis')
    op.execute('CREATE EXTENSION IF NOT EXISTS timescaledb')
    op.execute('CREATE EXTENSION IF NOT EXISTS pgcrypto')

    op.create_table(
        'users',
        sa.Column('id', postgresql.UUID(as_uuid=False), primary_key=True),
        sa.Column('name', sa.String(120), nullable=False),
        sa.Column('email', sa.String(255), nullable=False, unique=True),
        sa.Column('phone', sa.String(32), nullable=True),
        sa.Column('role', sa.String(40), nullable=False),
        sa.Column('zone_id', postgresql.UUID(as_uuid=False), nullable=True),
        sa.Column('preferred_language', sa.String(8), nullable=False, server_default='en'),
        sa.Column('notification_enabled', sa.Boolean(), nullable=False, server_default=sa.text('true')),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()')),
    )

    op.create_table(
        'monitoring_zones',
        sa.Column('id', postgresql.UUID(as_uuid=False), primary_key=True),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('zone_type', sa.String(20), nullable=False),
        sa.Column('geometry', sa.types.UserDefinedType(), nullable=False),
        sa.Column('imd_station_id', sa.String(64), nullable=True),
        sa.Column('population', sa.Integer(), nullable=True),
        sa.Column('region_id', sa.String(64), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()')),
    )

    op.create_table(
        'monitoring_readings',
        sa.Column('time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('zone_id', postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('parameter', sa.String(40), nullable=False),
        sa.Column('value', sa.Numeric(12, 3), nullable=False),
        sa.Column('unit', sa.String(20), nullable=False),
        sa.Column('source', sa.String(32), nullable=False),
        sa.Column('quality', sa.String(32), nullable=True),
    )
    op.execute("SELECT create_hypertable('monitoring_readings','time', if_not_exists => TRUE)")

    op.create_table(
        'met_data',
        sa.Column('time', sa.DateTime(timezone=True), nullable=False),
        sa.Column('zone_id', postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('wind_speed_kmh', sa.Numeric(10, 3), nullable=False),
        sa.Column('wind_dir_deg', sa.Numeric(10, 3), nullable=False),
        sa.Column('temp_c', sa.Numeric(10, 3), nullable=False),
        sa.Column('humidity_pct', sa.Numeric(10, 3), nullable=False),
        sa.Column('source', sa.String(32), nullable=False, server_default='imd'),
    )
    op.execute("SELECT create_hypertable('met_data','time', if_not_exists => TRUE)")

    op.create_table(
        'industries',
        sa.Column('id', postgresql.UUID(as_uuid=False), primary_key=True),
        sa.Column('name', sa.String(200), nullable=False),
        sa.Column('category', sa.String(80), nullable=False),
        sa.Column('zone_id', postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('contact_email', sa.String(255), nullable=True),
        sa.Column('green_score', sa.Numeric(8, 2), nullable=False, server_default='50'),
        sa.Column('cpcb_id', sa.String(100), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()')),
    )

    op.create_table(
        'prescribed_limits',
        sa.Column('id', postgresql.UUID(as_uuid=False), primary_key=True, server_default=sa.text('gen_random_uuid()')),
        sa.Column('parameter', sa.String(40), nullable=False),
        sa.Column('zone_type', sa.String(30), nullable=False),
        sa.Column('upper_limit', sa.Numeric(10, 3), nullable=True),
        sa.Column('lower_limit', sa.Numeric(10, 3), nullable=True),
        sa.Column('unit', sa.String(20), nullable=False),
        sa.Column('cpcb_standard', sa.String(80), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()')),
    )

    op.create_table(
        'monitoring_reports',
        sa.Column('id', postgresql.UUID(as_uuid=False), primary_key=True),
        sa.Column('zone_id', postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('status', sa.String(30), nullable=False),
        sa.Column('verified_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cpcb_status', sa.String(30), nullable=False, server_default='not_submitted'),
        sa.Column('cpcb_submission_id', sa.String(80), nullable=True),
        sa.Column('cpcb_submitted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('cpcb_error_code', sa.String(80), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()')),
    )

    op.create_table(
        'anomaly_alerts',
        sa.Column('id', postgresql.UUID(as_uuid=False), primary_key=True),
        sa.Column('zone_id', postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('parameter', sa.String(40), nullable=False),
        sa.Column('value', sa.Numeric(10, 3), nullable=False),
        sa.Column('limit_value', sa.Numeric(10, 3), nullable=False),
        sa.Column('severity', sa.String(20), nullable=False),
        sa.Column('probable_source', sa.String(255), nullable=True),
        sa.Column('triggered_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('resolved_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('assigned_to', postgresql.UUID(as_uuid=False), nullable=True),
    )

    op.create_table(
        'alert_deliveries',
        sa.Column('id', postgresql.UUID(as_uuid=False), primary_key=True),
        sa.Column('alert_id', postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('recipient_user_id', postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('channel', sa.String(20), nullable=False),
        sa.Column('phone', sa.String(32), nullable=False),
        sa.Column('message_body', sa.Text(), nullable=False),
        sa.Column('status', sa.String(20), nullable=False),
        sa.Column('twilio_sid', sa.String(120), nullable=True),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        'festival_simulations',
        sa.Column('id', postgresql.UUID(as_uuid=False), primary_key=True),
        sa.Column('festival_name', sa.String(80), nullable=False),
        sa.Column('shut_unit_ids', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('start_date', sa.Date(), nullable=False),
        sa.Column('end_date', sa.Date(), nullable=False),
        sa.Column('aqi_delta', sa.Numeric(10, 3), nullable=False),
        sa.Column('confidence_low', sa.Numeric(10, 3), nullable=False),
        sa.Column('confidence_high', sa.Numeric(10, 3), nullable=False),
        sa.Column('heatmap_geojson', postgresql.JSONB(), nullable=True),
        sa.Column('created_by', postgresql.UUID(as_uuid=False), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()')),
    )

    op.create_table(
        'health_impact_scores',
        sa.Column('id', postgresql.UUID(as_uuid=False), primary_key=True),
        sa.Column('zone_id', postgresql.UUID(as_uuid=False), nullable=False),
        sa.Column('period_start', sa.Date(), nullable=False),
        sa.Column('period_end', sa.Date(), nullable=False),
        sa.Column('daly_per_1000', sa.Numeric(10, 4), nullable=False),
        sa.Column('life_years_lost', sa.Numeric(10, 4), nullable=False),
        sa.Column('dominant_pollutant', sa.String(40), nullable=False),
        sa.Column('population_estimate', sa.Integer(), nullable=False),
        sa.Column('computed_at', sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        'cpcb_audit_log',
        sa.Column('id', postgresql.UUID(as_uuid=False), primary_key=True),
        sa.Column('report_id', postgresql.UUID(as_uuid=False), nullable=True),
        sa.Column('action', sa.String(30), nullable=False),
        sa.Column('request_payload', sa.Text(), nullable=False),
        sa.Column('response_payload', sa.Text(), nullable=True),
        sa.Column('http_status', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('NOW()')),
    )


def downgrade() -> None:
    for table in [
        'cpcb_audit_log', 'health_impact_scores', 'festival_simulations', 'alert_deliveries', 'anomaly_alerts',
        'monitoring_reports', 'prescribed_limits', 'industries', 'met_data', 'monitoring_readings', 'monitoring_zones', 'users'
    ]:
        op.drop_table(table)
